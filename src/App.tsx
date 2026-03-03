import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import MainLayout from './components/Layout/MainLayout';
import Dashboard from './pages/Dashboard';
import ShipmentList from './pages/ShipmentList';
import ShipmentWorkspace from './pages/ShipmentWorkspace';
import TemplateStudio from './pages/TemplateStudio';
import TemplateLibrary from './pages/TemplateLibrary';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/shipments" element={<ShipmentList />} />
            <Route path="/shipments/:id" element={<ShipmentWorkspace />} />
            <Route path="/templates" element={<TemplateStudio />} />
            <Route path="/template-library" element={<TemplateLibrary />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
