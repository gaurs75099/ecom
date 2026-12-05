import { TextField } from '@mui/material';

export function FormField({
  label,
  id,
  type = 'text',
  value,
  onChange,
  onBlur,
  error,
  autoComplete,
  inputMode,
  maxLength,
  placeholder,
  disabled,
  multiline,
  rows,
  endAdornment,
}) {
  return (
    <TextField
      id={id}
      label={label}
      type={type}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      error={Boolean(error)}
      helperText={error || undefined}
      autoComplete={autoComplete}
      placeholder={placeholder}
      disabled={disabled}
      multiline={multiline}
      rows={rows}
      fullWidth
      size="small"
      inputProps={{
        inputMode,
        maxLength,
      }}
      InputProps={endAdornment ? { endAdornment } : undefined}
    />
  );
}
