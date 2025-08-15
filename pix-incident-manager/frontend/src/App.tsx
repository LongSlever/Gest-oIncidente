import {
  ChakraProvider,      // seu provider atual (que pede value)
  defaultSystem,       // system pronto
  Box,
} from '@chakra-ui/react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import IncidentsList from './pages/IncidentsList';
import IncidentsNew from './pages/IncidentsNew';

export default function App() {
  return (
    <ChakraProvider value={defaultSystem}>
      <BrowserRouter>
        <Navbar />
        <Box maxW="6xl" mx="auto" px={4} py={4}>
          <Routes>
            <Route path="/" element={<Navigate to="/incidents" replace />} />
            <Route path="/incidents" element={<IncidentsList />} />
            <Route path="/incidents/new" element={<IncidentsNew />} />
          </Routes>
        </Box>
      </BrowserRouter>
    </ChakraProvider>
  );
}
