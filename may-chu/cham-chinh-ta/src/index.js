// Cloudflare Worker: giữ khoá API, để trang tĩnh không lộ khoá. Phần xử lý ở cham.js.
import Anthropic from '@anthropic-ai/sdk';
import { xuLy } from './cham.js';

export default { fetch: (req, env) => xuLy(req, env, new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 90_000 })) };
