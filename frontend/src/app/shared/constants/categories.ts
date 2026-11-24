import { ServiceCategory, UrgencyLevel } from '../models';

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  { id: 'eletrica', name: 'Eletrica', icon: 'flash', color: '#F39C12', description: 'Instalacoes, reparos e manutencao eletrica' },
  { id: 'hidraulica', name: 'Hidraulica', icon: 'water', color: '#3498DB', description: 'Encanamentos, vazamentos e instalacoes' },
  { id: 'pintura', name: 'Pintura', icon: 'color-palette', color: '#9B59B6', description: 'Pintura interna, externa e acabamentos' },
  { id: 'marcenaria', name: 'Marcenaria', icon: 'construct', color: '#8B4513', description: 'Moveis, portas, janelas e carpintaria' },
  { id: 'ar_condicionado', name: 'Ar-condicionado', icon: 'snow', color: '#00BCD4', description: 'Instalacao, manutencao e limpeza de ar-condicionado' },
  { id: 'limpeza', name: 'Limpeza', icon: 'sparkles', color: '#27AE60', description: 'Limpeza geral, pos-obra e especializada' },
  { id: 'informatica', name: 'Informatica', icon: 'laptop', color: '#2C3E50', description: 'Formatacao, redes e manutencao de computadores' },
  { id: 'jardinagem', name: 'Jardinagem', icon: 'leaf', color: '#2ECC71', description: 'Jardins, paisagismo e corte de grama' },
  { id: 'alvenaria', name: 'Alvenaria', icon: 'business', color: '#E74C3C', description: 'Paredes, revestimentos e reformas' },
  { id: 'seguranca', name: 'Seguranca', icon: 'shield-checkmark', color: '#34495E', description: 'Cameras, alarmes e fechaduras' },
  { id: 'desentupimento', name: 'Desentupimento', icon: 'aperture', color: '#E67E22', description: 'Desentupimento de pias, ralos e esgoto' },
  { id: 'mudanca', name: 'Mudanca', icon: 'cube', color: '#1ABC9C', description: 'Transporte e montagem de moveis' },
];

export interface UrgencyOption {
  id: UrgencyLevel;
  label: string;
  description: string;
  icon: string;
  color: string;
  extraFee: number;
}

export const URGENCY_OPTIONS: UrgencyOption[] = [
  { id: 'normal', label: 'Normal', description: 'Agendar para os proximos dias', icon: 'calendar', color: '#27AE60', extraFee: 0 },
  { id: 'urgente', label: 'Urgente', description: 'Hoje ou amanha', icon: 'time', color: '#F39C12', extraFee: 30 },
  { id: 'emergencia', label: 'Emergencia', description: 'Nas proximas horas', icon: 'warning', color: '#E74C3C', extraFee: 80 },
];
