# File Security Implementation

This document describes the comprehensive file security measures implemented in the AI Business Proposal tool.

## Overview

The application now includes multiple layers of security for file uploads and storage:

1. **AES-256 Encryption** for BLOB filenames at rest
2. **File Sanitization** and virus scanning using ClamAV
3. **Size Limits** and MIME type validation
4. **Environment-based Configuration** for security settings

## Security Features

### 1. File Encryption

All uploaded files are stored with encrypted filenames using AES-256-GCM encryption:

- **Algorithm**: AES-256-GCM with authenticated encryption
- **Key Management**: Uses `ENCRYPTION_KEY` environment variable (64-character hex string)
- **Filename Protection**: Original filenames are encrypted and stored separately
- **Secure Storage**: Only encrypted filenames are stored on disk

#### Implementation Details

```typescript
// Encrypt filename
const encryptedFilename = FileEncryption.encryptFilename(originalFilename);

// Decrypt filename
const originalFilename = FileEncryption.decryptFilename(encryptedFilename);
```

### 2. Virus Scanning

Files are scanned for malware using ClamAV:

- **Scanner**: ClamAV antivirus engine
- **Integration**: Docker container with health checks
- **Bypass Option**: Can be disabled via `BYPASS_VIRUS_SCAN` environment variable
- **Error Handling**: Graceful fallback if ClamAV is unavailable

#### ClamAV Configuration

```yaml
clamav:
  image: clamav/clamav:stable
  ports:
    - "3310:3310"
  volumes:
    - clamav_data:/var/lib/clamav
  healthcheck:
    test: ["CMD", "clamdscan", "--version"]
```

### 3. File Validation

Comprehensive file validation includes:

- **Size Limits**: Configurable via `MAX_FILE_SIZE_MB` (default: 50MB)
- **MIME Type Allowlist**: Configurable via `ALLOWED_MIME_TYPES`
- **Filename Sanitization**: Removes dangerous characters and prevents directory traversal
- **Extension Validation**: Ensures file extensions match MIME types

#### Default Allowed MIME Types

- `application/pdf`
- `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
- `application/msword`

### 4. Environment Configuration

Security settings are controlled via environment variables:

```bash
# Security Settings
MAX_FILE_SIZE_MB=50
ENABLE_VIRUS_SCAN=true
BYPASS_VIRUS_SCAN=false
CLAMSCAN_PATH=/usr/bin/clamscan
ALLOWED_MIME_TYPES=application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword
ENCRYPTION_KEY=replace-with-32-byte-hex
```

## File Processing Flow

### 1. Upload Process

```mermaid
graph TD
    A[File Upload] --> B[Multer Validation]
    B --> C[Size Check]
    C --> D[MIME Type Check]
    D --> E[Filename Sanitization]
    E --> F[Virus Scan]
    F --> G[Encrypt Filename]
    G --> H[Store Securely]
    H --> I[Create Database Record]
```

### 2. Security Validation Steps

1. **Initial Upload**: File uploaded to temporary location
2. **Size Validation**: Check against configured limits
3. **MIME Validation**: Verify against allowlist
4. **Filename Sanitization**: Remove dangerous characters
5. **Virus Scanning**: Scan with ClamAV (if enabled)
6. **Encryption**: Encrypt filename for storage
7. **Secure Storage**: Move to encrypted location
8. **Database Record**: Store metadata with encrypted path

### 3. File Retrieval

When retrieving files:

1. **Database Lookup**: Find document by ID
2. **Path Decryption**: Decrypt stored file path
3. **File Access**: Access encrypted file location
4. **Content Processing**: Extract text or serve file

## Security Classes

### FileEncryption

Handles AES-256-GCM encryption/decryption of filenames:

```typescript
class FileEncryption {
  static encryptFilename(filename: string): string
  static decryptFilename(encryptedFilename: string): string
  static generateSecureFilename(originalFilename: string): string
}
```

### FileSanitizer

Handles file validation and sanitization:

```typescript
class FileSanitizer {
  static scanForViruses(filePath: string): Promise<ScanResult>
  static sanitizeFilename(filename: string): string
  static validateFileSize(fileSize: number): ValidationResult
  static validateMimeType(mimeType: string): ValidationResult
  static validateFile(filePath: string, ...): Promise<ValidationResult>
}
```

### SecureFileStorage

Manages secure file storage operations:

```typescript
class SecureFileStorage {
  static storeFile(filePath: string, ...): Promise<StorageResult>
  static retrieveFile(encryptedFilename: string): Promise<RetrievalResult>
}
```

## Error Handling

The system includes comprehensive error handling:

- **Validation Errors**: Clear messages for file validation failures
- **Encryption Errors**: Graceful handling of encryption/decryption failures
- **Virus Scan Errors**: Fallback behavior when ClamAV is unavailable
- **File Access Errors**: Proper cleanup of temporary files on failure

## Development vs Production

### Development Mode

- Virus scanning can be bypassed via `BYPASS_VIRUS_SCAN=true`
- More permissive error messages
- Detailed logging of security operations

### Production Mode

- All security features enabled by default
- Strict validation and error handling
- Minimal error information exposed to clients

## Security Best Practices

1. **Key Management**: Use strong, randomly generated encryption keys
2. **Regular Updates**: Keep ClamAV virus definitions updated
3. **Monitoring**: Monitor file upload patterns and security events
4. **Backup**: Ensure encrypted files are included in backup procedures
5. **Access Control**: Implement proper authentication and authorization

## Troubleshooting

### Common Issues

1. **ClamAV Not Available**: Set `BYPASS_VIRUS_SCAN=true` for development
2. **Encryption Key Issues**: Ensure `ENCRYPTION_KEY` is exactly 64 characters
3. **File Size Limits**: Adjust `MAX_FILE_SIZE_MB` as needed
4. **MIME Type Restrictions**: Update `ALLOWED_MIME_TYPES` for additional formats

### Logging

Security operations are logged with appropriate detail levels:

- File validation results
- Encryption/decryption operations
- Virus scan results
- Error conditions and cleanup operations

## Compliance

This implementation helps meet various security requirements:

- **Data Protection**: Encrypted storage of sensitive filenames
- **Malware Prevention**: Virus scanning of all uploads
- **Input Validation**: Comprehensive file validation
- **Audit Trail**: Detailed logging of security operations
- **Access Control**: Secure file retrieval mechanisms
