import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  Request,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request as ExpressRequest, Response } from 'express';
import { ErrorDto } from '@app/modules/session/dtos/responses/error-res.dto';
import { StudyResultsResDto } from './dtos/responses/study-results-res.dto';
import { StudyResultsControllerInterface } from './study-results.controller.interface';
import { StudyResultsService } from './study-results.service';

@ApiTags('study results')
@ApiBearerAuth('auth')
@Controller('study')
export class StudyResultsController implements StudyResultsControllerInterface {
  constructor(private readonly studyResultsService: StudyResultsService) {}

  @Get(':id/results')
  @ApiOperation({ summary: 'Get aggregate results for a study' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: StudyResultsResDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async getResults(
    @Param('id', ParseIntPipe) studyId: number,
    @Request() req: ExpressRequest,
  ): Promise<StudyResultsResDto> {
    return this.studyResultsService.getResults(req.userId, studyId);
  }

  @Get(':id/export')
  @ApiOperation({ summary: 'Export anonymized study results' })
  @ApiParam({ name: 'id', type: Number })
  @ApiQuery({
    name: 'format',
    required: false,
    enum: ['csv', 'json'],
    description: 'Defaults to csv',
  })
  @ApiProduces('text/csv', 'application/json')
  @ApiResponse({ status: 200, description: 'Results export file' })
  @ApiResponse({ status: 400, type: ErrorDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async exportResults(
    @Param('id', ParseIntPipe) studyId: number,
    @Query('format') format: string | undefined,
    @Request() req: ExpressRequest,
    @Res() response: Response,
  ): Promise<void> {
    const exportFormat = format ?? 'csv';
    if (exportFormat !== 'csv' && exportFormat !== 'json') {
      throw new BadRequestException('Export format must be csv or json');
    }

    const body = await this.studyResultsService.exportResults(
      req.userId,
      studyId,
      exportFormat,
    );
    const contentType =
      exportFormat === 'csv'
        ? 'text/csv; charset=utf-8'
        : 'application/json; charset=utf-8';
    response.setHeader('Content-Type', contentType);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="study-${studyId}-results.${exportFormat}"`,
    );
    response.send(body);
  }
}
