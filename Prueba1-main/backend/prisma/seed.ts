import { prisma } from '../src/config/prisma.js';
import bcrypt from 'bcryptjs';

async function main() {
  const passwordHash = await bcrypt.hash('Admin123!', 10);
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@trazabilidad.com' },
    update: {},
    create: {
      email: 'admin@trazabilidad.com',
      password: passwordHash,
      name: 'Administrador Principal',
      role: 'SUPER_ADMIN',
    },
  });

  console.log('Seeded SUPER_ADMIN user:', admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
