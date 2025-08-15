/**
 * Página: Novo Incidente (Chakra UI v3)
 */

import React, { useEffect, useState } from 'react';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Resolver, type SubmitHandler } from 'react-hook-form';
import { isAxiosError } from 'axios';
import { api } from '../api/client';

// Core Chakra v3
import {
  useDisclosure,
  Box,
  Button,
  Heading,
  Input,
  Textarea,
  VStack,
  HStack,
} from '@chakra-ui/react';

// Pacotes separados no v3
import { useToast } from '@chakra-ui/toast';
import { FormControl, FormLabel } from '@chakra-ui/form-control';
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
} from '@chakra-ui/modal';

type Provider = { id: string; name: string; slug: string };

const schema = z.object({
  title: z.string().min(3, 'Título muito curto'),
  description: z.string().min(3, 'Descrição muito curta'),

  // cliente (autocriado se não existir)
  clientExternalId: z.string().min(1, 'Informe o externalId do cliente'),
  clientName: z.string().min(2, 'Nome muito curto').optional(),
  contactEmail: z.string().email('E-mail inválido').optional(),

  // domínio
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  source: z.enum(['MANUAL', 'INTEGRATION', 'IMPORT']).default('MANUAL'),

  // relacionamentos opcionais
  errorCodeCode: z.string().optional(),
  providerSlug: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function IncidentsNew() {
  const toast = useToast();

  // Estilos reutilizáveis (evita props duplicadas)
  const fieldStyles = {
    bg: 'gray.50',
    borderWidth: '1px',
    borderColor: 'gray.200',
    _dark: { bg: 'gray.700', borderColor: 'gray.600' },
  } as const;

  const selectStyles = {
    as: 'select' as const,
    rounded: 'md',
    px: 3,
    py: 2,
    ...fieldStyles,
  };

  // providers para o select
  const [providers, setProviders] = useState<Provider[]>([]);
  const loadProviders = () =>
    api
      .get<Provider[]>('/providers')
      .then((r) => setProviders(r.data))
      .catch(() => setProviders([]));

  useEffect(() => {
    loadProviders();
  }, []);

  // RHF + zod
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema) as unknown as Resolver<FormData>,
    defaultValues: { priority: 'MEDIUM', source: 'MANUAL' },
  });

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    try {
      await api.post('/incidents', data);
      toast({ title: 'Incidente criado', status: 'success' });
      reset();
    } catch (err: unknown) {
      const msg = isAxiosError(err)
        ? (err.response?.data as { error?: string } | undefined)?.error ?? 'Erro ao criar. Tente novamente.'
        : (err as Error)?.message ?? 'Erro ao criar. Tente novamente.';
      toast({ title: 'Falha', description: msg, status: 'error' });
    }
  };

  // Chakra v3: useDisclosure expõe "open"
  const { open, onOpen, onClose } = useDisclosure();

  return (
    <>
      {/* MODAL: novo provider */}
      <ProviderCreateModal
        isOpen={open}
        onClose={onClose}
        onCreated={() => {
          onClose();
          loadProviders();
          toast({ title: 'Provider criado', status: 'success' });
        }}
      />

      {/* FORM PRINCIPAL */}
      <Box maxW="860px" mx="auto" p={{ base: 4, md: 6 }}>
        <Box
          bg="white"
          _dark={{ bg: 'gray.800' }}
          borderWidth="1px"
          borderColor="gray.200"
          rounded="lg"
          shadow="sm"
          p={{ base: 4, md: 6 }}
        >
          <Heading size="md" mb={4}>
            Novo Incidente
          </Heading>

          <VStack
            as="form"
            align="stretch"
            gap={4}
            onSubmit={handleSubmit(onSubmit)}
          >
            <FormControl isInvalid={!!errors.title}>
              <FormLabel mb={1}>Título</FormLabel>
              <Input placeholder="Título" {...fieldStyles} {...register('title')} />
            </FormControl>

            <FormControl isInvalid={!!errors.description}>
              <FormLabel mb={1}>Descrição</FormLabel>
              <Textarea placeholder="Descrição" {...fieldStyles} {...register('description')} />
            </FormControl>

            <FormControl isInvalid={!!errors.clientExternalId}>
              <FormLabel mb={1}>clientExternalId</FormLabel>
              <Input
                placeholder="ex.: alpha-001"
                {...fieldStyles}
                {...register('clientExternalId')}
              />
            </FormControl>

            <FormControl>
              <FormLabel mb={1}>Nome do cliente (opcional)</FormLabel>
              <Input placeholder="Usado se for novo" {...fieldStyles} {...register('clientName')} />
            </FormControl>

            <FormControl>
              <FormLabel mb={1}>E-mail do cliente (opcional)</FormLabel>
              <Input type="email" placeholder="cliente@email.com" {...fieldStyles} {...register('contactEmail')} />
            </FormControl>

            <FormControl>
              <FormLabel mb={1}>Prioridade</FormLabel>
              <Box {...selectStyles} {...register('priority')}>
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </Box>
            </FormControl>

            <FormControl>
              <FormLabel mb={1}>Origem (source)</FormLabel>
              <Box {...selectStyles} {...register('source')}>
                <option value="MANUAL">MANUAL</option>
                <option value="INTEGRATION">INTEGRAÇÃO</option>
                <option value="IMPORT">IMPORT</option>
              </Box>
            </FormControl>

            <FormControl>
              <FormLabel mb={1}>Provider</FormLabel>
              <HStack>
                <Box {...selectStyles} flex="1" {...register('providerSlug')}>
                  <option value="">(sem provider)</option>
                  {providers.map((p) => (
                    <option key={p.id} value={p.slug}>
                      {p.name}
                    </option>
                  ))}
                </Box>
                <Button variant="outline" onClick={onOpen}>
                  Novo provider
                </Button>
              </HStack>
            </FormControl>

            <FormControl>
              <FormLabel mb={1}>errorCodeCode (opcional)</FormLabel>
              <Input
                placeholder="ex.: INSUFFICIENT_BALANCE"
                {...fieldStyles}
                {...register('errorCodeCode')}
              />
            </FormControl>

            <Button type="submit" colorScheme="blue" loading={isSubmitting}>
              Salvar
            </Button>
          </VStack>
        </Box>
      </Box>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Modal de criação de Provider (Chakra v3)                           */
/* ------------------------------------------------------------------ */
const providerSchema = z.object({
  name: z.string().min(2, 'Nome muito curto'),
  slug: z
    .string()
    .min(2, 'Slug muito curto')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use letras minúsculas, números e hífens'),
  apiBase: z.union([z.string().url('URL inválida'), z.literal('')]).optional(),
});
type ProviderForm = z.infer<typeof providerSchema>;

function ProviderCreateModal(props: {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { isOpen, onClose, onCreated } = props;
  const toast = useToast();

  // estilos de campo unificados (evita _dark duplicado)
  const fieldStyles = {
    bg: 'gray.50',
    borderWidth: '1px',
    borderColor: 'gray.200',
    _dark: { bg: 'gray.700', borderColor: 'gray.600' },
  } as const;

  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors },
    reset,
  } = useForm<ProviderForm>({
    resolver: zodResolver(providerSchema) as unknown as Resolver<ProviderForm>,
    defaultValues: { name: '', slug: '', apiBase: '' },
  });

  const submit: SubmitHandler<ProviderForm> = async (data) => {
    try {
      await api.post('/providers', {
        name: data.name,
        slug: data.slug,
        apiBase: data.apiBase || undefined,
      });
      reset();
      onCreated();
    } catch (err: unknown) {
      const msg = isAxiosError(err)
        ? (err.response?.data as { error?: string } | undefined)?.error ?? 'Erro ao criar provider.'
        : (err as Error)?.message ?? 'Erro ao criar provider.';
      toast({ title: 'Falha', description: msg, status: 'error' });
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size="md">
      {/* overlay mais escuro para contraste */}
      <ModalOverlay bg="blackAlpha.700" />
      <ModalContent
        borderRadius="lg"
        p={6}
        bg="white"
        _dark={{ bg: 'gray.800' }}
        mx={4} // margin lateral em telas pequenas
      >
        <ModalHeader>Novo Provider</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack as="form" id="provider-form" align="stretch" gap={4}>
            <FormControl isInvalid={!!errors.name}>
              <FormLabel mb={1}>Nome</FormLabel>
              <Input placeholder="ex.: Banco X" {...fieldStyles} {...register('name')} />
            </FormControl>

            <FormControl isInvalid={!!errors.slug}>
              <FormLabel mb={1}>Slug</FormLabel>
              <Input placeholder="ex.: banco-x" {...fieldStyles} {...register('slug')} />
            </FormControl>

            <FormControl isInvalid={!!errors.apiBase}>
              <FormLabel mb={1}>API base (opcional)</FormLabel>
              <Input
                placeholder="https://api.exemplo.com"
                {...fieldStyles}
                {...register('apiBase')}
              />
            </FormControl>
          </VStack>
        </ModalBody>

        <ModalFooter gap={3}>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button colorScheme="blue" loading={isSubmitting} onClick={handleSubmit(submit)}>
            Salvar
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
