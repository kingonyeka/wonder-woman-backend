import { registerAs } from '@nestjs/config';
import { join } from 'path';


export default registerAs('database', () => ({
  url: process.env.DATABASE_URL,

  ssl:
    process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: true }
      : false,

  synchronize: process.env.NODE_ENV !== 'production',

  logging: process.env.NODE_ENV === 'development',

  entities: [join(__dirname, '../../**/*.entity.js')],
}));