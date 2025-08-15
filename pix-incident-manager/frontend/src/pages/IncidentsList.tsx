/**
 * Página: Listagem de Incidentes (com editar/excluir rápidos)
 */
import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import {
  Box,
  Heading,
  HStack,
  chakra,        // para chakraficar o select nativo
  Input,
  Button,
  Grid,
  GridItem,
  Badge,
  Text,
  VStack,
} from '@chakra-ui/react';
import StatCards from '../components/StatCards';
import type { Incident } from '../types';
import { createStandaloneToast } from '@chakra-ui/toast';

// Select nativo estilizado
const CSelect = chakra('select');

export default function IncidentsList() {
  // Em algumas versões, createStandaloneToast retorna { toast }
  const { toast } = createStandaloneToast();

  const [items, setItems] = useState<Incident[]>([]);
  const [status, setStatus] = useState<string>('');
  const [ext, setExt] = useState('');
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set()); // ids com operação

  // estado local p/ edição inline
  const [edit, setEdit] = useState<Record<string, { status: string; priority: string }>>({});

  const load = async () => {
    try {
      const params: Record<string, string> = {};
      if (status) params.status = status;
      if (ext) params.clientExternalId = ext;

      const r = await api.get<Incident[]>('/incidents', { params });
      setItems(r.data);
    } catch {
      toast({
        title: 'Falha ao carregar incidentes',
        status: 'error',
      });
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startEdit = (it: Incident) => {
    setEdit((prev) => ({
      ...prev,
      [it.id]: { status: it.status, priority: it.priority },
    }));
  };

  const cancelEdit = (id: string) => {
    setEdit((prev) => {
      const p = { ...prev };
      delete p[id];
      return p;
    });
  };

  const saveEdit = async (id: string) => {
    const data = edit[id];
    if (!data) return;

    try {
      setLoadingIds((s) => new Set([...s, id]));
      await api.patch(`/incidents/${id}`, {
        status: data.status,
        priority: data.priority,
      });
      toast({ title: 'Incidente atualizado', status: 'success' });
      cancelEdit(id);
      await load();
    } catch {
      toast({ title: 'Falha ao atualizar', status: 'error' });
    } finally {
      setLoadingIds((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Excluir este incidente? Essa ação é permanente.')) return;

    try {
      setLoadingIds((s) => new Set([...s, id]));
      await api.delete(`/incidents/${id}`);
      toast({ title: 'Incidente excluído', status: 'success' });
      await load();
    } catch {
      toast({ title: 'Falha ao excluir', status: 'error' });
    } finally {
      setLoadingIds((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
    }
  };

  return (
    <Box px={2}>
      <Heading size="md" mt={4}>
        Incidentes
      </Heading>

      <StatCards />

      <HStack mt={4} gap={3}>
        <CSelect
          value={status}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            setStatus(e.target.value)
          }
          maxW="260px"
          borderWidth="1px"
          borderRadius="md"
          p={2}
        >
          <option value="">(todos)</option>
          <option value="OPEN">OPEN</option>
          <option value="IN_ANALYSIS">IN_ANALYSIS</option>
          <option value="WAITING_THIRD_PARTY">WAITING_THIRD_PARTY</option>
          <option value="WAITING_CLIENT">WAITING_CLIENT</option>
          <option value="RESOLVED">RESOLVED</option>
          <option value="CANCELLED">CANCELLED</option>
        </CSelect>

        <Input
          placeholder="clientExternalId (ex.: alpha-001)"
          value={ext}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setExt(e.target.value)
          }
          maxW="260px"
        />

        <Button onClick={load} colorScheme="blue">
          Filtrar
        </Button>
      </HStack>

      <Grid templateColumns={['1fr', '1fr 1fr', '1fr 1fr 1fr']} gap={4} mt={4}>
        {items.map((it) => {
          const isBusy = loadingIds.has(it.id);
          const isEditing = !!edit[it.id];

          return (
            <GridItem key={it.id}>
              <Box borderWidth="1px" borderRadius="lg" p={4}>
                <VStack align="start" gap={2}>
                  <Heading size="sm">{it.title}</Heading>

                  <Text fontSize="sm" color="gray.600">
                    {new Date(it.openedAt).toLocaleString()}
                  </Text>

                  {!isEditing ? (
                    <>
                      <HStack gap={2}>
                        <Badge>{it.status}</Badge>
                        <Badge colorScheme="purple">{it.priority}</Badge>
                      </HStack>

                      {it.description && (
                        <Text
                          fontSize="sm"
                          mt={1}
                          style={{
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {it.description}
                        </Text>
                      )}

                      <HStack pt={2} gap={2}>
                        <Button size="sm" variant="outline" onClick={() => startEdit(it)}>
                          Editar
                        </Button>

                        <Button
                          size="sm"
                          colorScheme="red"
                          onClick={() => remove(it.id)}
                          // Chakra v3 usa `loading` (v2 usava isLoading)
                          loading={isBusy}
                        >
                          Excluir
                        </Button>
                      </HStack>
                    </>
                  ) : (
                    <>
                      <HStack gap={2} w="100%">
                        <CSelect
                          value={edit[it.id].status}
                          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                            setEdit((prev) => ({
                              ...prev,
                              [it.id]: { ...prev[it.id], status: e.target.value },
                            }))
                          }
                          borderWidth="1px"
                          borderRadius="md"
                          p={2}
                        >
                          <option value="OPEN">OPEN</option>
                          <option value="IN_ANALYSIS">IN_ANALYSIS</option>
                          <option value="WAITING_THIRD_PARTY">
                            WAITING_THIRD_PARTY
                          </option>
                          <option value="WAITING_CLIENT">WAITING_CLIENT</option>
                          <option value="RESOLVED">RESOLVED</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </CSelect>

                        <CSelect
                          value={edit[it.id].priority}
                          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                            setEdit((prev) => ({
                              ...prev,
                              [it.id]: { ...prev[it.id], priority: e.target.value },
                            }))
                          }
                          borderWidth="1px"
                          borderRadius="md"
                          p={2}
                        >
                          <option value="LOW">LOW</option>
                          <option value="MEDIUM">MEDIUM</option>
                          <option value="HIGH">HIGH</option>
                          <option value="CRITICAL">CRITICAL</option>
                        </CSelect>
                      </HStack>

                      <HStack pt={2}>
                        <Button
                          size="sm"
                          colorScheme="blue"
                          onClick={() => saveEdit(it.id)}
                          loading={isBusy}
                        >
                          Salvar
                        </Button>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => cancelEdit(it.id)}
                        >
                          Cancelar
                        </Button>
                      </HStack>
                    </>
                  )}
                </VStack>
              </Box>
            </GridItem>
          );
        })}
      </Grid>
    </Box>
  );
}
