import { StudyResultsResDto } from './dtos/responses/study-results-res.dto';

export type StudyResultsExportFormat = 'csv' | 'json';

export interface StudyResultsServiceInterface {
  getResults(userId: number, studyId: number): Promise<StudyResultsResDto>;
  exportResults(
    userId: number,
    studyId: number,
    format: StudyResultsExportFormat,
  ): Promise<string>;
}
