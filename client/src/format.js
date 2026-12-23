export const formatRupees = (amount) => `₹${amount.toLocaleString('en-IN')}`;

export const formatDate = (date) =>
  new Date(date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
