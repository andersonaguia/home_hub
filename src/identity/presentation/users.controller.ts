import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AdminTokenGuard } from '../../shared/presentation/admin-token.guard.js';
import { ConfirmChannelLink } from '../application/confirm-channel-link.js';
import { CreateUser } from '../application/create-user.js';
import { ListUsers } from '../application/list-users.js';
import {
  confirmChannelLinkBodySchema,
  createUserBodySchema,
  toUserResponse,
  userIdParamSchema,
  userListResponseSchema,
  userResponseSchema,
  type ConfirmChannelLinkBody,
  type CreateUserBody,
  type UserResponse,
} from './users.schema.js';

@ApiTags('Usuários')
@ApiBearerAuth()
@UseGuards(AdminTokenGuard)
@Controller('v1/users')
export class UsersController {
  constructor(
    @Inject(CreateUser) private readonly createUser: CreateUser,
    @Inject(ListUsers) private readonly listUsers: ListUsers,
    @Inject(ConfirmChannelLink)
    private readonly confirmChannelLink: ConfirmChannelLink,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Cadastra um usuário' })
  @ApiCreatedResponse({ standardSchema: userResponseSchema })
  async create(
    @Body({ schema: createUserBodySchema }) body: CreateUserBody,
  ): Promise<UserResponse> {
    const { user } = await this.createUser.execute(body);
    return toUserResponse(user);
  }

  @Get()
  @ApiOperation({ summary: 'Lista os usuários e seus canais vinculados' })
  @ApiOkResponse({ standardSchema: userListResponseSchema })
  async list(): Promise<{ users: UserResponse[] }> {
    const { users } = await this.listUsers.execute();
    return { users: users.map(toUserResponse) };
  }

  @Post(':id/channels/confirm')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Vincula ao usuário a conta que enviou /start',
    description:
      'A pessoa envia /start ao bot e recebe um código válido por 15 minutos. ' +
      'Informe aqui esse código para concluir o vínculo.',
  })
  @ApiOkResponse({ standardSchema: userResponseSchema })
  async confirmChannel(
    @Param('id', { schema: userIdParamSchema }) id: string,
    @Body({ schema: confirmChannelLinkBodySchema })
    body: ConfirmChannelLinkBody,
  ): Promise<UserResponse> {
    const { user } = await this.confirmChannelLink.execute({
      userId: id,
      code: body.code,
    });
    return toUserResponse(user);
  }
}
