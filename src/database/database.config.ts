import { registerAs } from '@nestjs/config';

export default registerAs('database', () => ({
  url: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
  synchronize: process.env.NODE_ENV !== 'production', // auto-creates tables in dev
  logging: process.env.NODE_ENV === 'development', // logs SQL queries in dev
  entities: [__dirname + '/../../**/*.entity{.ts,.js}'], // finds all entities
}));
