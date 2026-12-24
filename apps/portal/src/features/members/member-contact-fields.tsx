import { TextField } from '@repzin/ui';

export type MemberContact = {
  name: string;
  phoneNumber: string;
  emergencyPhoneNumber: string;
};

export function MemberContactFields({
  value,
  onChange,
  editing = false,
}: {
  value: MemberContact;
  onChange: (value: MemberContact) => void;
  editing?: boolean;
}) {
  return (
    <>
      <TextField
        label="Full name"
        required
        maxLength={200}
        value={value.name}
        onChange={(event) => onChange({ ...value, name: event.currentTarget.value })}
      />
      <TextField
        label="Mobile number"
        required
        type="tel"
        placeholder="07X XXX XXXX"
        maxLength={32}
        value={value.phoneNumber}
        onChange={(event) => onChange({ ...value, phoneNumber: event.currentTarget.value })}
      />
      <TextField
        label="Emergency contact phone"
        required={!editing}
        type="tel"
        maxLength={32}
        value={value.emergencyPhoneNumber}
        onChange={(event) =>
          onChange({ ...value, emergencyPhoneNumber: event.currentTarget.value })
        }
      />
    </>
  );
}
