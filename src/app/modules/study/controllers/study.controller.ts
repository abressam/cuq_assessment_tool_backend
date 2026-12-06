import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Request,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request as ExpressRequest } from 'express';
import { ErrorDto } from '@app/modules/session/dtos/responses/error-res.dto';
import { CreateStudyDto } from '../dtos/requests/create-study-req.dto';
import { PutStudyDto } from '../dtos/requests/put-study-req.dto';
import { DeleteStudyResDto } from '../dtos/responses/delete-study-res.dto';
import { GetStudiesResDto } from '../dtos/responses/get-studies-res.dto';
import { GetStudyResDto } from '../dtos/responses/get-study-res.dto';
import { StudyService } from '../services/study.service';
import { StudyControllerInterface } from './study.controller.interface';

@ApiTags('study')
@ApiBearerAuth('auth')
@Controller('study')
export class StudyController implements StudyControllerInterface {
  constructor(private readonly studyService: StudyService) {}

  @Get()
  @ApiOperation({ summary: "List the authenticated user's studies" })
  @ApiResponse({ status: 200, type: GetStudiesResDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  async getStudies(@Request() req: ExpressRequest) {
    return this.studyService.getStudies(req.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a study' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: GetStudyResDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async getStudy(
    @Param('id', ParseIntPipe) studyId: number,
    @Request() req: ExpressRequest,
  ) {
    return this.studyService.getStudy(req.userId, studyId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a study' })
  @ApiResponse({ status: 201, type: GetStudyResDto })
  @ApiResponse({ status: 400, type: ErrorDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  async postStudy(
    @Body() body: CreateStudyDto,
    @Request() req: ExpressRequest,
  ) {
    return this.studyService.postStudy(req.userId, body);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a study' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: GetStudyResDto })
  @ApiResponse({ status: 400, type: ErrorDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async putStudy(
    @Param('id', ParseIntPipe) studyId: number,
    @Body() body: PutStudyDto,
    @Request() req: ExpressRequest,
  ) {
    return this.studyService.putStudy(req.userId, studyId, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a study' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: DeleteStudyResDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async deleteStudy(
    @Param('id', ParseIntPipe) studyId: number,
    @Request() req: ExpressRequest,
  ) {
    return this.studyService.deleteStudy(req.userId, studyId);
  }
}
