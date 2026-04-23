import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import databaseConfig from './database.config';

@Module({
  imports: [
    
    TypeOrmModule.forRootAsync({
        imports: [ConfigModule.forFeature(databaseConfig)],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
            type: 'postgres',
            url: config.get<string>('database.url'),
            ssl: config.get('database.ssl'),
            synchronize: config.get<boolean>('database.synchronize'),
            logging: config.get('database.logging'),
            maxQueryExecutionTime: config.get<number>('database.maxQueryExecutionTime'),
            entities: config.get<string[]>('database.entities'),
            autoLoadEntities: true, 
  }),
})
  ],
})
export class DatabaseModule {}