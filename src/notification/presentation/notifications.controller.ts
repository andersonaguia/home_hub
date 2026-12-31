import {
  BadGatewayException,
  Body,
  Controller,
  HttpCode,
  Inject,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AdminTokenGuard } from '../../shared/presentation/admin-token.guard.js';
import { SendDirectNotification } from '../application/send-direct-notification.js';
import {
  sendNotificationBodySchema,
  sendNotificationResponseSchema,
  toSendNotificationResponse,
  type SendNotificationBody,
  type SendNotificationResponse,
} from './notifications.schema.js';

@ApiTags('Notificações')
@ApiBearerAuth()
@UseGuards(AdminTokenGuard)
@Controller('v1/notifications')
export class NotificationsController {
  constructor(
    @Inject(SendDirectNotification)
    private readonly sendDirectNotification: SendDirectNotification,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Envia uma mensagem direta a um usuário',
    description: 'Entrega pelos canais que o usuário tem vinculados.',
  })
  @ApiOkResponse({
    description: 'Ao menos um canal entregou',
    standardSchema: sendNotificationResponseSchema,
  })
  @ApiBadGatewayResponse({
    description: 'Nenhum canal conseguiu entregar',
    standardSchema: sendNotificationResponseSchema,
  })
  async send(
    @Body({ schema: sendNotificationBodySchema }) body: SendNotificationBody,
  ): Promise<SendNotificationResponse> {
    const { deliveries } = await this.sendDirectNotification.execute(body);
    const response = toSendNotificationResponse(deliveries);

    const anyDelivered = deliveries.some(
      (delivery) => delivery.result.status === 'delivered',
    );
    if (!anyDelivered) throw new BadGatewayException(response);
    return response;
  }
}
