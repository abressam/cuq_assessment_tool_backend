import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import {
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '@app/modules/session/decorators/public.decorator';
import { ErrorDto } from '@app/modules/session/dtos/responses/error-res.dto';
import { ParticipantSessionResDto } from '../dtos/responses/participant-session-res.dto';
import { ParticipantProgressResDto } from '../dtos/responses/participant-progress-res.dto';
import { PublicStudyResDto } from '../dtos/responses/public-study-res.dto';
import { StartParticipationDto } from '../dtos/requests/start-participation-req.dto';
import { PublicStudyService } from '../services/public-study.service';
import { PublicStudyControllerInterface } from './public-study.controller.interface';

@ApiTags('public study')
@Controller('public/studies')
@Public()
export class PublicStudyController implements PublicStudyControllerInterface {
  constructor(private readonly publicStudyService: PublicStudyService) {}

  @Get(':shareToken')
  @ApiOperation({ summary: 'Get the public study details and consent term' })
  @ApiParam({ name: 'shareToken', type: String })
  @ApiResponse({ status: 200, type: PublicStudyResDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async getPublicStudy(
    @Param('shareToken') shareToken: string,
  ): Promise<PublicStudyResDto> {
    return this.publicStudyService.getPublicStudy(shareToken);
  }

  @Post(':shareToken/participants')
  @ApiOperation({
    summary: 'Accept the consent term and start an anonymous participation',
  })
  @ApiParam({ name: 'shareToken', type: String })
  @ApiResponse({ status: 201, type: ParticipantSessionResDto })
  @ApiResponse({ status: 400, type: ErrorDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async startParticipation(
    @Param('shareToken') shareToken: string,
    @Body() body: StartParticipationDto,
  ): Promise<ParticipantSessionResDto> {
    return this.publicStudyService.startParticipation(shareToken, body);
  }

  @Get(':shareToken/participants/session')
  @ApiOperation({
    summary: 'Get the current participant sequence and progress',
  })
  @ApiParam({ name: 'shareToken', type: String })
  @ApiHeader({ name: 'x-participant-token', required: true })
  @ApiResponse({ status: 200, type: ParticipantProgressResDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async getParticipation(
    @Param('shareToken') shareToken: string,
    @Headers('x-participant-token') participantToken: string,
  ): Promise<ParticipantProgressResDto> {
    return this.publicStudyService.getParticipation(
      shareToken,
      participantToken,
    );
  }
}
