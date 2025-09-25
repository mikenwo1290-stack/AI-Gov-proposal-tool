import crypto from 'crypto';
import { spawn } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import { env } from '@gov-proposal-ai/shared';

const execAsync = promisify(spawn);

/**
 * AES-256 encryption utilities for filename encryption
 */
export class FileEncryption {
  private static readonly algorithm = 'aes-256-gcm';
  private static readonly keyLength = 32; // 256 bits
  
  /**
   * Encrypt a filename using AES-256-GCM
   */
  static encryptFilename(filename: string): string {
    try {
      // Convert hex key to buffer
      const key = Buffer.from(env.ENCRYPTION_KEY, 'hex');
      
      // Generate random IV
      const iv = crypto.randomBytes(16);
      
      // Create cipher
      const cipher = crypto.createCipherGCM(this.algorithm, key, iv);
      cipher.setAAD(Buffer.from('filename-encryption', 'utf8'));
      
      // Encrypt filename
      let encrypted = cipher.update(filename, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      // Get auth tag
      const authTag = cipher.getAuthTag();
      
      // Combine IV + authTag + encrypted data
      const combined = iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
      
      return combined;
    } catch (error) {
      console.error('Error encrypting filename:', error);
      throw new Error('Failed to encrypt filename');
    }
  }
  
  /**
   * Decrypt a filename using AES-256-GCM
   */
  static decryptFilename(encryptedFilename: string): string {
    try {
      // Convert hex key to buffer
      const key = Buffer.from(env.ENCRYPTION_KEY, 'hex');
      
      // Split combined data
      const parts = encryptedFilename.split(':');
      if (parts.length !== 3) {
        throw new Error('Invalid encrypted filename format');
      }
      
      const iv = Buffer.from(parts[0], 'hex');
      const authTag = Buffer.from(parts[1], 'hex');
      const encrypted = parts[2];
      
      // Create decipher
      const decipher = crypto.createDecipherGCM(this.algorithm, key, iv);
      decipher.setAAD(Buffer.from('filename-encryption', 'utf8'));
      decipher.setAuthTag(authTag);
      
      // Decrypt filename
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      console.error('Error decrypting filename:', error);
      throw new Error('Failed to decrypt filename');
    }
  }
  
  /**
   * Generate a secure encrypted filename for storage
   */
  static generateSecureFilename(originalFilename: string): string {
    // Create a hash of the original filename for uniqueness
    const hash = crypto.createHash('sha256').update(originalFilename).digest('hex').substring(0, 16);
    
    // Encrypt the original filename
    const encryptedName = this.encryptFilename(originalFilename);
    
    // Create a safe filename using the hash and encrypted data
    const safeFilename = `${hash}-${encryptedName.replace(/[^a-zA-Z0-9]/g, '')}`;
    
    return safeFilename;
  }
}

/**
 * File sanitization and virus scanning utilities
 */
export class FileSanitizer {
  /**
   * Scan file for viruses using ClamAV
   */
  static async scanForViruses(filePath: string): Promise<{ clean: boolean; message: string }> {
    // Skip virus scanning if bypassed
    if (env.BYPASS_VIRUS_SCAN) {
      console.log('Virus scanning bypassed for development');
      return { clean: true, message: 'Virus scanning bypassed' };
    }
    
    // Skip if virus scanning is disabled
    if (!env.ENABLE_VIRUS_SCAN) {
      return { clean: true, message: 'Virus scanning disabled' };
    }
    
    try {
      const clamscanPath = env.CLAMSCAN_PATH || 'clamscan';
      
      return new Promise((resolve, reject) => {
        const process = spawn(clamscanPath, ['--no-summary', '--infected', filePath]);
        
        let stdout = '';
        let stderr = '';
        
        process.stdout?.on('data', (data) => {
          stdout += data.toString();
        });
        
        process.stderr?.on('data', (data) => {
          stderr += data.toString();
        });
        
        process.on('close', (code) => {
          if (code === 0) {
            resolve({ clean: true, message: 'File is clean' });
          } else if (code === 1) {
            resolve({ clean: false, message: 'Virus detected in file' });
          } else {
            reject(new Error(`ClamAV scan failed with code ${code}: ${stderr}`));
          }
        });
        
        process.on('error', (error) => {
          reject(new Error(`Failed to run ClamAV: ${error.message}`));
        });
      });
    } catch (error) {
      console.error('Virus scan error:', error);
      throw new Error('Failed to scan file for viruses');
    }
  }
  
  /**
   * Sanitize filename by removing dangerous characters
   */
  static sanitizeFilename(filename: string): string {
    // Remove or replace dangerous characters
    return filename
      .replace(/[<>:"/\\|?*]/g, '_') // Replace dangerous chars with underscore
      .replace(/\.\./g, '_') // Prevent directory traversal
      .replace(/^\./, '_') // Prevent hidden files
      .trim()
      .substring(0, 255); // Limit length
  }
  
  /**
   * Validate file size against configured limits
   */
  static validateFileSize(fileSize: number): { valid: boolean; message: string } {
    const maxSizeBytes = env.MAX_FILE_SIZE_MB * 1024 * 1024;
    
    if (fileSize > maxSizeBytes) {
      return {
        valid: false,
        message: `File size ${(fileSize / 1024 / 1024).toFixed(2)}MB exceeds maximum allowed size of ${env.MAX_FILE_SIZE_MB}MB`
      };
    }
    
    return { valid: true, message: 'File size is valid' };
  }
  
  /**
   * Validate MIME type against allowlist
   */
  static validateMimeType(mimeType: string): { valid: boolean; message: string } {
    if (!env.ALLOWED_MIME_TYPES.includes(mimeType)) {
      return {
        valid: false,
        message: `MIME type '${mimeType}' is not allowed. Allowed types: ${env.ALLOWED_MIME_TYPES.join(', ')}`
      };
    }
    
    return { valid: true, message: 'MIME type is valid' };
  }
  
  /**
   * Comprehensive file validation
   */
  static async validateFile(filePath: string, originalFilename: string, mimeType: string, fileSize: number): Promise<{
    valid: boolean;
    sanitizedFilename: string;
    encryptedFilename: string;
    errors: string[];
  }> {
    const errors: string[] = [];
    
    // Sanitize filename
    const sanitizedFilename = this.sanitizeFilename(originalFilename);
    
    // Validate file size
    const sizeValidation = this.validateFileSize(fileSize);
    if (!sizeValidation.valid) {
      errors.push(sizeValidation.message);
    }
    
    // Validate MIME type
    const mimeValidation = this.validateMimeType(mimeType);
    if (!mimeValidation.valid) {
      errors.push(mimeValidation.message);
    }
    
    // Scan for viruses
    try {
      const virusScan = await this.scanForViruses(filePath);
      if (!virusScan.clean) {
        errors.push(virusScan.message);
      }
    } catch (error) {
      errors.push(`Virus scan failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    
    // Generate encrypted filename
    const encryptedFilename = FileEncryption.generateSecureFilename(sanitizedFilename);
    
    return {
      valid: errors.length === 0,
      sanitizedFilename,
      encryptedFilename,
      errors
    };
  }
}

/**
 * File storage utilities with encryption
 */
export class SecureFileStorage {
  /**
   * Store file with encrypted filename
   */
  static async storeFile(filePath: string, originalFilename: string, mimeType: string, fileSize: number): Promise<{
    success: boolean;
    encryptedFilePath: string;
    encryptedFilename: string;
    errors: string[];
  }> {
    try {
      // Validate file
      const validation = await FileSanitizer.validateFile(filePath, originalFilename, mimeType, fileSize);
      
      if (!validation.valid) {
        return {
          success: false,
          encryptedFilePath: '',
          encryptedFilename: '',
          errors: validation.errors
        };
      }
      
      // Generate encrypted filename with extension
      const ext = path.extname(originalFilename);
      const encryptedFilename = validation.encryptedFilename + ext;
      
      // Create encrypted file path
      const encryptedFilePath = path.join(env.BLOB_STORAGE_DIR, encryptedFilename);
      
      // Ensure directory exists
      await fs.mkdir(env.BLOB_STORAGE_DIR, { recursive: true });
      
      // Move file to encrypted location
      await fs.rename(filePath, encryptedFilePath);
      
      return {
        success: true,
        encryptedFilePath,
        encryptedFilename,
        errors: []
      };
    } catch (error) {
      console.error('Error storing file securely:', error);
      return {
        success: false,
        encryptedFilePath: '',
        encryptedFilename: '',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }
  
  /**
   * Retrieve file by encrypted filename
   */
  static async retrieveFile(encryptedFilename: string): Promise<{
    success: boolean;
    filePath: string;
    originalFilename: string;
    error?: string;
  }> {
    try {
      const encryptedFilePath = path.join(env.BLOB_STORAGE_DIR, encryptedFilename);
      
      // Check if file exists
      await fs.access(encryptedFilePath);
      
      // Extract original filename from encrypted filename
      const hash = encryptedFilename.split('-')[0];
      const encryptedPart = encryptedFilename.substring(hash.length + 1);
      
      // Remove extension for decryption
      const ext = path.extname(encryptedFilename);
      const encryptedWithoutExt = encryptedPart.replace(ext, '');
      
      // Decrypt filename
      const originalFilename = FileEncryption.decryptFilename(encryptedWithoutExt) + ext;
      
      return {
        success: true,
        filePath: encryptedFilePath,
        originalFilename
      };
    } catch (error) {
      console.error('Error retrieving file:', error);
      return {
        success: false,
        filePath: '',
        originalFilename: '',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}
