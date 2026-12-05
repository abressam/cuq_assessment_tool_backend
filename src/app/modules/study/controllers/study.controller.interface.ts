import type { Request } from 'express';
import { CreateStudyDto } from '../dtos/requests/create-study-req.dto';
import { PutStudyDto } from '../dtos/requests/put-study-req.dto';
import { DeleteStudyResDto } from '../dtos/responses/delete-study-res.dto';
import { GetStudiesResDto } from '../dtos/responses/get-studies-res.dto';
import { GetStudyResDto } from '../dtos/responses/get-study-res.dto';

export interface StudyControllerInterface {
  getStudies(req: Request): Promise<GetStudiesResDto>;
  getStudy(studyId: number, req: Request): Promise<GetStudyResDto>;
  postStudy(body: CreateStudyDto, req: Request): Promise<GetStudyResDto>;
  putStudy(
    studyId: number,
    body: PutStudyDto,
    req: Request,
  ): Promise<GetStudyResDto>;
  deleteStudy(studyId: number, req: Request): Promise<DeleteStudyResDto>;
}
