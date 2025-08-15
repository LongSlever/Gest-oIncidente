/** Cards de estatística consumindo /incidents/stats */
import { SimpleGrid, Box, Text, Heading } from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { StatsResponse } from '../types';

export default function StatCards() {
  const [stats, setStats] = useState<StatsResponse | null>(null);

  useEffect(() => {
    api
      .get<StatsResponse>('/incidents/stats')
      .then((r) => setStats(r.data))
      .catch(() => setStats(null));
  }, []);

  if (!stats) return null;

  return (
    <SimpleGrid columns={[1, 2, 4]} gap={4} mt={4}>
      <Card label="Total" value={stats.total} />
      {Object.entries(stats.porStatus).map(([k, v]) => (
        <Card key={k} label={`Status ${k}`} value={v} />
      ))}
    </SimpleGrid>
  );
}

function Card({ label, value }: { label: string; value: number }) {
  return (
    <Box borderWidth="1px" borderRadius="lg" p={4}>
      <Text fontSize="sm" color="gray.600">
        {label}
      </Text>
      <Heading size="lg" mt={1}>
        {value}
      </Heading>
    </Box>
  );
}
