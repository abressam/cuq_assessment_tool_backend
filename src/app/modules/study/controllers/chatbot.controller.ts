import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorDto } from '@app/modules/session/dtos/responses/error-res.dto';
import { AdminGuard } from '../guards/admin.guard';
import { PutChatbotDto } from '../dtos/requests/put-chatbot-req.dto';
import { DeleteChatbotResDto } from '../dtos/responses/delete-chatbot-res.dto';
import { GetChatbotResDto } from '../dtos/responses/get-chatbot-res.dto';
import { GetChatbotsResDto } from '../dtos/responses/get-chatbots-res.dto';
import { ChatbotService } from '../services/chatbot.service';
import { ChatbotControllerInterface } from './chatbot.controller.interface';

@ApiTags('chatbot')
@ApiBearerAuth('auth')
@Controller('chatbot')
export class ChatbotController implements ChatbotControllerInterface {
  constructor(private readonly chatbotService: ChatbotService) {}

  @Get()
  @ApiOperation({ summary: 'List available chatbots' })
  @ApiResponse({ status: 200, type: GetChatbotsResDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  async getChatbots() {
    return this.chatbotService.getChatbots();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a chatbot' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: GetChatbotResDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async getChatbot(@Param('id', ParseIntPipe) chatbotId: number) {
    return this.chatbotService.getChatbot(chatbotId);
  }

  @Post()
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Create a chatbot (administrators only)' })
  @ApiResponse({ status: 201, type: GetChatbotResDto })
  @ApiResponse({ status: 400, type: ErrorDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  @ApiResponse({ status: 403, type: ErrorDto })
  async postChatbot(@Body() body: PutChatbotDto) {
    return this.chatbotService.postChatbot(body);
  }

  @Put(':id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Update a chatbot (administrators only)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: GetChatbotResDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  @ApiResponse({ status: 403, type: ErrorDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  async putChatbot(
    @Param('id', ParseIntPipe) chatbotId: number,
    @Body() body: PutChatbotDto,
  ) {
    return this.chatbotService.putChatbot(chatbotId, body);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Delete a chatbot (administrators only)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: DeleteChatbotResDto })
  @ApiResponse({ status: 401, type: ErrorDto })
  @ApiResponse({ status: 403, type: ErrorDto })
  @ApiResponse({ status: 404, type: ErrorDto })
  @ApiResponse({ status: 409, type: ErrorDto })
  async deleteChatbot(@Param('id', ParseIntPipe) chatbotId: number) {
    return this.chatbotService.deleteChatbot(chatbotId);
  }
}
