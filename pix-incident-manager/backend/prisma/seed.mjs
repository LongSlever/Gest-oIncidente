/**
 * Script de Seed do Banco de Dados
 * ---------------------------------
 * Objetivo:
 * - Criar registros iniciais no banco para facilitar testes e uso do sistema.
 * - Preencher tabela ErrorCodes com erros comuns do PIX Automático.
 * - Criar um cliente de exemplo para simular operações reais.
 * 
 * Observações:
 * - Usa "upsert" para evitar duplicação caso o seed seja rodado mais de uma vez.
 */

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  // Erro genérico
  await prisma.errorCode.upsert({
    where: { code: 'UNKNOWN_ERROR' },
    update: {},
    create: {
      code: 'UNKNOWN_ERROR',
      title: 'Erro Desconhecido',
      description: 'Erro genérico retornado pelo banco/fornecedor.',
      impact: 'HIGH',
      probableCause: 'Problemas intermitentes na infraestrutura do banco.',
      workaround: 'Cobrança via PIX normal e reprocessar após janela do banco.'
    }
  });

  // Saldo insuficiente
  await prisma.errorCode.upsert({
    where: { code: 'INSUFFICIENT_BALANCE' },
    update: {},
    create: {
      code: 'INSUFFICIENT_BALANCE',
      title: 'Saldo Insuficiente',
      description: 'Cliente sem saldo no momento da cobrança automática.',
      impact: 'LOW',
      probableCause: 'Saldo indisponível na conta do pagador.',
      workaround: 'Cobrança manual pelo PIX normal ou aguardar próxima tentativa.'
    }
  });

  // Cliente de exemplo
  await prisma.client.upsert({
    where: { externalId: 'alpha-001' },
    update: {},
    create: {
      name: 'Academia Alpha',
      externalId: 'alpha-001',
      contactEmail: 'financeiro@alpha.com'
    }
  });
}

main()
  .then(async () => {
    console.log('✅ Seed concluído.');
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Seed falhou:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
