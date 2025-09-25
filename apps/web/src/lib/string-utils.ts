/**
 * Calculate Levenshtein distance between two strings
 * @param str1 First string
 * @param str2 Second string
 * @returns Distance between strings (0 = identical, higher = more different)
 */
export function levenshteinDistance(str1: string, str2: string): number {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null))
  
  for (let i = 0; i <= str1.length; i++) {
    matrix[0][i] = i
  }
  
  for (let j = 0; j <= str2.length; j++) {
    matrix[j][0] = j
  }
  
  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,     // deletion
        matrix[j - 1][i] + 1,     // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      )
    }
  }
  
  return matrix[str2.length][str1.length]
}

/**
 * Find the most similar strings from a list using Levenshtein distance
 * @param target Target string to find matches for
 * @param candidates List of candidate strings
 * @param maxResults Maximum number of results to return
 * @returns Array of {text, distance, similarity} sorted by similarity (highest first)
 */
export function findSimilarStrings(
  target: string, 
  candidates: string[], 
  maxResults: number = 5
): Array<{text: string, distance: number, similarity: number}> {
  const results = candidates.map(candidate => {
    const distance = levenshteinDistance(target.toLowerCase(), candidate.toLowerCase())
    const maxLength = Math.max(target.length, candidate.length)
    const similarity = maxLength === 0 ? 1 : (maxLength - distance) / maxLength
    
    return {
      text: candidate,
      distance,
      similarity
    }
  })
  
  return results
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, maxResults)
    .filter(result => result.similarity > 0.1) // Only return reasonably similar matches
}

/**
 * Extract unresolved placeholders from template content
 * @param content Template content (HTML or text)
 * @returns Array of unresolved placeholder names
 */
export function extractUnresolvedPlaceholders(content: string): string[] {
  // Match patterns like {placeholder}, {{placeholder}}, [placeholder], etc.
  const placeholderPatterns = [
    /\{([^}]+)\}/g,           // {placeholder}
    /\{\{([^}]+)\}\}/g,       // {{placeholder}}
    /\[([^\]]+)\]/g,          // [placeholder]
    /\$\{([^}]+)\}/g,         // ${placeholder}
    /\{\%([^%]+)\%\}/g,       // {%placeholder%}
  ]
  
  const placeholders = new Set<string>()
  
  placeholderPatterns.forEach(pattern => {
    let match
    while ((match = pattern.exec(content)) !== null) {
      const placeholder = match[1].trim()
      if (placeholder && !placeholder.startsWith('http') && !placeholder.includes('.')) {
        placeholders.add(placeholder)
      }
    }
  })
  
  return Array.from(placeholders)
}
