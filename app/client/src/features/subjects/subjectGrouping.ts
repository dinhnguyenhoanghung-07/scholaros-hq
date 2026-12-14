export interface SubjectPartitionResult<T> {
  officialSubjects: T[];
  selfManagedSubjects: T[];
}

export function partitionSubjectsByCurriculum<T extends { id: string }>(
  subjects: readonly T[],
  getTotalLessonCount: (subject: T) => number
): SubjectPartitionResult<T> {
  const officialSubjects: T[] = [];
  const selfManagedSubjects: T[] = [];

  for (const subject of subjects) {
    if (getTotalLessonCount(subject) > 0) {
      officialSubjects.push(subject);
    } else {
      selfManagedSubjects.push(subject);
    }
  }

  return { officialSubjects, selfManagedSubjects };
}
