export function getPasswordChecklist(password) {
  const value = typeof password === 'string' ? password : '';
  return [
    { id: 'len', met: value.length >= 8 && value.length <= 64 },
    { id: 'space', met: value.length > 0 && !/\s/.test(value) },
    { id: 'upper', met: /[A-Z]/.test(value) },
    { id: 'lower', met: /[a-z]/.test(value) },
    { id: 'digit', met: /\d/.test(value) },
    { id: 'special', met: /[^A-Za-z0-9]/.test(value) },
  ];
}
