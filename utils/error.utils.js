module.exports = {
  formatValidation(err) {
    const details = Object.keys(err.errors || {}).map((key) => ({
      field: key,
      message: err.errors[key].message,
    }));
    return { message: 'Validation error', details };
  },
  formatDuplicate(err) {
    const fields = Object.keys(err.keyValue || {});
    return {
      message: 'Duplicate key',
      details: fields.map((f) => ({ field: f, message: `Duplicate value: ${err.keyValue[f]}` })),
    };
  },
};
