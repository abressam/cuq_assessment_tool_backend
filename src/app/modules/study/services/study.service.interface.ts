import { CreateStudyDto } from '../dtos/requests/create-study-req.dto';
import { PutStudyDto } from '../dtos/requests/put-study-req.dto';
import { DeleteStudyResDto } from '../dtos/responses/delete-study-res.dto';
import { GetStudiesResDto } from '../dtos/responses/get-studies-res.dto';
import { GetStudyResDto } from '../dtos/responses/get-study-res.dto';

export interface StudyServiceInterface {
  getStudies(userId: number): Promise<GetStudiesResDto>;
  getStudy(userId: number, studyId: number): Promise<GetStudyResDto>;
  postStudy(userId: number, body: CreateStudyDto): Promise<GetStudyResDto>;
  putStudy(
    userId: number,
    studyId: number,
    body: PutStudyDto,
  ): Promise<GetStudyResDto>;
  deleteStudy(userId: number, studyId: number): Promise<DeleteStudyResDto>;
}
