import serverless from 'serverless-http';
import { createApp } from '../../server';

let cachedHandler: any;

export const handler = async (event: any, context: any) => {
  if (!cachedHandler) {
    process.env.NETLIFY = 'true';
    const app = await createApp();
    cachedHandler = serverless(app);
  }
  return cachedHandler(event, context);
};
