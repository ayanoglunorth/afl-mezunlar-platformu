import type { Profile } from '@/types/database';

interface MatchResult {
  userId: string;
  score: number;
  reasons: string[];
}

/**
 * Calculate match suggestions for a user based on shared interests and departments
 * 
 * Scoring:
 * - Same department: +40
 * - Each shared interest (max 3 counted): +15
 * - Field of study matches student interest: +10
 * - Same graduation decade: +5
 */
export function calculateMatchScore(userA: Profile, userB: Profile): MatchResult | null {
  // Don't match users with themselves
  if (userA.id === userB.id) return null;

  // Students should not match with students
  if (userA.role === 'student' && userB.role === 'student') return null;

  let score = 0;
  const reasons: string[] = [];

  // Department match
  if (userA.department && userB.department) {
    const deptA = userA.department.toLowerCase().trim();
    const deptB = userB.department.toLowerCase().trim();
    if (deptA === deptB) {
      score += 40;
      reasons.push('Aynı bölüm');
    }
  }

  // Shared interests
  if (userA.interests.length > 0 && userB.interests.length > 0) {
    const interestsA = new Set(userA.interests.map(i => i.toLowerCase().trim()));
    const shared = userB.interests.filter(i => interestsA.has(i.toLowerCase().trim()));
    const count = Math.min(shared.length, 3);
    if (count > 0) {
      score += 15 * count;
      reasons.push(`${count} ortak ilgi alanı`);
    }
  }

  // Field of study matches interest
  if (userA.role === 'student' && userB.field_of_study) {
    const fieldLower = userB.field_of_study.toLowerCase();
    const hasMatch = userA.interests.some(interest => 
      fieldLower.includes(interest.toLowerCase()) || 
      interest.toLowerCase().includes(fieldLower.split(' ')[0])
    );
    if (hasMatch) {
      score += 10;
      reasons.push('Alan uyumu');
    }
  } else if (userB.role === 'student' && userA.field_of_study) {
    const fieldLower = userA.field_of_study.toLowerCase();
    const hasMatch = userB.interests.some(interest => 
      fieldLower.includes(interest.toLowerCase()) ||
      interest.toLowerCase().includes(fieldLower.split(' ')[0])
    );
    if (hasMatch) {
      score += 10;
      reasons.push('Alan uyumu');
    }
  }

  // Same graduation decade
  if (userA.graduation_year && userB.graduation_year) {
    const decadeA = Math.floor(userA.graduation_year / 10);
    const decadeB = Math.floor(userB.graduation_year / 10);
    if (decadeA === decadeB) {
      score += 5;
      reasons.push('Aynı dönem mezunu');
    }
  }

  // Minimum score threshold
  if (score < 10) return null;

  return {
    userId: userB.id,
    score,
    reasons,
  };
}

/**
 * Generate match suggestions for a given user against a pool of candidates
 */
export function generateSuggestions(
  user: Profile,
  candidates: Profile[],
  existingMatchUserIds: Set<string>,
  existingDismissedIds: Set<string>,
  maxSuggestions: number = 10
): MatchResult[] {
  const results: MatchResult[] = [];

  for (const candidate of candidates) {
    // Skip if already matched or dismissed
    if (existingMatchUserIds.has(candidate.id)) continue;
    if (existingDismissedIds.has(candidate.id)) continue;

    const result = calculateMatchScore(user, candidate);
    if (result) {
      results.push(result);
    }
  }

  // Sort by score descending
  results.sort((a, b) => b.score - a.score);

  return results.slice(0, maxSuggestions);
}
