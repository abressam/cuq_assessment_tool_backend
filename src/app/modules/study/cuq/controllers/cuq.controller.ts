import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '@app/modules/session/decorators/public.decorator';
import { ErrorDto } from '@app/modules/session/dtos/error.dto';
import { CuqQuestionnaireResDto } from '../dtos/cuq-questionnaire-res.dto';
import { CuqResultResDto } from '../dtos/cuq-result-res.dto';
import { SubmitCuqDto } from '../dtos/submit-cuq.dto';
import { CuqService } from '../services/cuq.service';

@ApiTags('CUQ')
@Controller('study/:studyId/chatbots/:chatbotId/cuq')
@Public()
export class CuqController {
  constructor(private readonly cuqService: CuqService) {}

  @Get()
  @ApiOperation({
    summary: 'Get CUQ questions and answer options for a study chatbot',
  })
  @ApiParam({ name: 'studyId', type: Number })
  @ApiParam({ name: 'chatbotId', type: Number })
  @ApiResponse({ status: 200, type: CuqQuestionnaireResDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async getQuestionnaire(
    @Param('studyId', ParseIntPipe) studyId: number,
    @Param('chatbotId', ParseIntPipe) chatbotId: number,
  ) {
    return this.cuqService.getQuestionnaire(studyId, chatbotId);
  }

  @Post()
  @ApiOperation({
    summary: 'Submit CUQ answers and calculate the score',
  })
  @ApiParam({ name: 'studyId', type: Number })
  @ApiParam({ name: 'chatbotId', type: Number })
  @ApiResponse({ status: 201, type: CuqResultResDto })
  @ApiResponse({ status: 400, type: ErrorDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async submitAssessment(
    @Param('studyId', ParseIntPipe) studyId: number,
    @Param('chatbotId', ParseIntPipe) chatbotId: number,
    @Body() body: SubmitCuqDto,
  ) {
    return this.cuqService.submitAssessment(studyId, chatbotId, body);
  }
}
