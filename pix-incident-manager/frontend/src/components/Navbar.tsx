/** Navbar simples com Chakra (compatível Chakra v3) */
import { Box, Flex, Heading, HStack, chakra } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';

// cria um Link do React Router com suporte a props do Chakra
const RRLink = chakra(RouterLink);

export default function Navbar() {
  return (
    <Box bg="gray.800" color="white" px={6} py={3} shadow="md">
      <Flex align="center" justify="space-between">
        <Heading size="md">Pix Incident Manager</Heading>

        {/* no v3 use gap em vez de spacing */}
        <HStack gap={6}>
          <RRLink to="/incidents" _hover={{ textDecoration: 'underline' }}>
            Incidentes
          </RRLink>
          <RRLink to="/incidents/new" _hover={{ textDecoration: 'underline' }}>
            Novo Incidente
          </RRLink>
        </HStack>
      </Flex>
    </Box>
  );
}
