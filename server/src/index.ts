import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth';
import usersRoutes from './routes/users';
import rolesRoutes from './routes/roles';
import orgRoutes from './routes/org';
import delegationsRoutes from './routes/delegations';
import formsRoutes from './routes/forms';
import requestsRoutes from './routes/requests';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/roles', rolesRoutes);
app.use('/api/org', orgRoutes);
app.use('/api/delegations', delegationsRoutes);
app.use('/api/forms', formsRoutes);
app.use('/api/requests', requestsRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🚀 NPT System Backend API Server running on http://localhost:${PORT}`);
});
