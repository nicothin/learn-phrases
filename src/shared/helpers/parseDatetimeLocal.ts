export const parseDatetimeLocal = (str: string): number => {
  const [datePart, timePart] = str.split('T');

  if (datePart === undefined || timePart === undefined) return NaN;

  const [year, month, day] = datePart.split('-').map(Number);
  const [hours, minutes] = timePart.split(':').map(Number);

  if (
    year === undefined || month === undefined || day === undefined
    || hours === undefined || minutes === undefined
  ) {
    return NaN;
  }

  return new Date(year, month - 1, day, hours, minutes).getTime();
};
