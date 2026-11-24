import { Ionicons } from '@expo/vector-icons';
import { SERVICE_CATEGORIES, URGENCY_OPTIONS } from '../categories';

// O CategoryCard soma "20" ao fim da cor para fazer o fundo transparente,
// então a cor precisa ser hexadecimal de 6 dígitos.
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

describe('SERVICE_CATEGORIES', () => {
  it('não repete o id de nenhuma categoria', () => {
    const ids = SERVICE_CATEGORIES.map(category => category.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // O CategoryCard usa `category.icon as any`, então o TypeScript não pega um
  // nome de ícone errado; na tela ele vira um "?".
  it.each(SERVICE_CATEGORIES)('$id usa um ícone que existe no Ionicons', ({ icon }) => {
    expect(Ionicons.glyphMap).toHaveProperty(icon);
  });

  it.each(SERVICE_CATEGORIES)('$id tem cor hexadecimal de 6 dígitos', ({ color }) => {
    expect(color).toMatch(HEX_COLOR);
  });
});

describe('URGENCY_OPTIONS', () => {
  it.each(URGENCY_OPTIONS)('$id usa um ícone que existe no Ionicons', ({ icon }) => {
    expect(Ionicons.glyphMap).toHaveProperty(icon);
  });
});
