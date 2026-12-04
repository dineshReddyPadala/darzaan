import { Module } from '@nestjs/common';
import { Mailer } from '../../../../libs/mail/src/mailer';
import { ConsultationsController } from './controller';
import { ConsultationsService } from './service';

@Module({
  controllers: [ConsultationsController],
  providers: [ConsultationsService, Mailer],
  exports: [ConsultationsService],
})
export class ConsultationsModule {}
