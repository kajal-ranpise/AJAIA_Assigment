import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { seedDemoData } from './seed.js';

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.error('JWT_SECRET must be set in production');
  process.exit(1);
}

connectDB(process.env.MONGO_URI)
  .then(async () => {
    if (process.env.SEED_USERS !== 'false') await seedDemoData();
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to start', err);
    process.exit(1);
  });
