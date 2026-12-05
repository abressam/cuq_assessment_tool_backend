import type { Request, Response } from 'express';
import { StudyResultsResDto } from './dtos/responses/study-results-res.dto';

export interface StudyResultsControllerInterface {
  getResults(studyId: number, req: Request): Promise<StudyResultsResDto>;
  exportResults(
    studyId: number,
    format: string | undefined,
    req: Request,
    response: Response,
  ): Promise<void>;
}
