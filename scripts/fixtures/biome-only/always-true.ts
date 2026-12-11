// noUnnecessaryConditions reports the condition: an object is never falsy.
const value = { name: 'probe' };

export const describe = (): string => {
  if (value) {
    return value.name;
  }

  return 'none';
};
