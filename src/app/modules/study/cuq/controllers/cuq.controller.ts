import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import {
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '@app/modules/session/decorators/public.decorator';
import { ErrorDto } from '@app/modules/session/dtos/responses/error-res.dto';
import { CuqQuestionnaireResDto } from '../dtos/responses/cuq-questionnaire-res.dto';
import { CuqResultResDto } from '../dtos/responses/cuq-result-res.dto';
import { SubmitCuqDto } from '../dtos/requests/submit-cuq-req.dto';
import { CuqControllerInterface } from './cuq.controller.interface';
import { CuqService } from '../services/cuq.service';

@ApiTags('CUQ')
@Controller('public/studies/:shareToken/chatbots/:chatbotId/cuq')
@Public()
export class CuqController implements CuqControllerInterface {
  constructor(private readonly cuqService: CuqService) {}

  @Get()
  @ApiOperation({
    summary: 'Get CUQ questions and answer options for a study chatbot',
  })
  @ApiParam({ name: 'shareToken', type: String })
  @ApiParam({ name: 'chatbotId', type: Number })
  @ApiHeader({ name: 'x-participant-token', required: true })
  @ApiResponse({ status: 200, type: CuqQuestionnaireResDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async getQuestionnaire(
    @Param('shareToken') shareToken: string,
    @Param('chatbotId', ParseIntPipe) chatbotId: number,
    @Headers('x-participant-token') participantToken: string,
  ): Promise<CuqQuestionnaireResDto> {
    return this.cuqService.getQuestionnaire(
      shareToken,
      chatbotId,
      participantToken,
    );
  }

  @Post()
  @ApiOperation({
    summary: 'Submit CUQ answers and calculate the score',
  })
  @ApiParam({ name: 'shareToken', type: String })
  @ApiParam({ name: 'chatbotId', type: Number })
  @ApiHeader({ name: 'x-participant-token', required: true })
  @ApiResponse({ status: 201, type: CuqResultResDto })
  @ApiResponse({ status: 400, type: ErrorDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async submitAssessment(
    @Param('shareToken') shareToken: string,
    @Param('chatbotId', ParseIntPipe) chatbotId: number,
    @Headers('x-participant-token') participantToken: string,
    @Body() body: SubmitCuqDto,
  ): Promise<CuqResultResDto> {
    return this.cuqService.submitAssessment(
      shareToken,
      chatbotId,
      participantToken,
      body,
    );
  }
}
