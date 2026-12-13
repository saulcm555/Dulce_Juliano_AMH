import { ipDelServidorExpo, resolverUrlApi } from '../src/config/api';

describe('ipDelServidorExpo', () => {
  it('obtiene la IP del PC desde hostUri', () => {
    expect(ipDelServidorExpo('192.168.1.10:8081')).toBe('192.168.1.10');
  });

  it.each([undefined, '', 'localhost:8081', '127.0.0.1:8081', 'abc-anon-8081.exp.direct'])(
    'ignora %p porque no es una IP alcanzable desde el teléfono',
    (hostUri) => expect(ipDelServidorExpo(hostUri)).toBeNull(),
  );
});

describe('resolverUrlApi', () => {
  it('reemplaza localhost por la IP de Expo en un teléfono', () => {
    expect(resolverUrlApi({ configurada: 'http://localhost:3000', plataforma: 'android', ipExpo: '192.168.1.10' }))
      .toBe('http://192.168.1.10:3000');
    expect(resolverUrlApi({ configurada: 'http://127.0.0.1:3000', plataforma: 'ios', ipExpo: '192.168.1.10' }))
      .toBe('http://192.168.1.10:3000');
  });

  it('respeta una IP o dominio configurado explícitamente', () => {
    expect(resolverUrlApi({ configurada: 'http://10.0.2.2:3000', plataforma: 'android', ipExpo: '192.168.1.10' }))
      .toBe('http://10.0.2.2:3000');
    expect(resolverUrlApi({ configurada: 'https://api.ejemplo.com/', plataforma: 'ios', ipExpo: '192.168.1.10' }))
      .toBe('https://api.ejemplo.com');
  });

  it('en web mantiene localhost', () => {
    expect(resolverUrlApi({ configurada: 'http://localhost:3000', plataforma: 'web', ipExpo: '192.168.1.10' }))
      .toBe('http://localhost:3000');
  });

  it('sin URL ni IP de Expo usa los valores por defecto', () => {
    expect(resolverUrlApi({ plataforma: 'android', ipExpo: null })).toBe('http://10.0.2.2:3000');
    expect(resolverUrlApi({ plataforma: 'web', ipExpo: null })).toBe('http://localhost:3000');
    expect(resolverUrlApi({ configurada: '  ', plataforma: 'android', ipExpo: '192.168.1.10' }))
      .toBe('http://192.168.1.10:3000');
  });

  it('conserva la ruta y no rompe con una URL mal escrita', () => {
    expect(resolverUrlApi({ configurada: 'http://localhost:3000/api/', plataforma: 'ios', ipExpo: '192.168.1.10' }))
      .toBe('http://192.168.1.10:3000/api');
    expect(resolverUrlApi({ configurada: 'no-es-url/', plataforma: 'android', ipExpo: null })).toBe('no-es-url');
  });
});
