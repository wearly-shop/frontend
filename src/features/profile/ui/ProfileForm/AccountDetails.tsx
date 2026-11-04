'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  readAccountProfile,
  type AccountProfile,
} from '@/features/profile/ui/ProfileForm/accountProfile';
import { useTranslation } from '@/i18n/useTranslation';
import { useGetCurrentUserQuery } from '@/store/endpoints/authEndpoints';
import { usePatchProfileMutation } from '@/store/endpoints/profilesEndpoints';

const ADDRESS_KEY = 'wearly.profile.address';

type AddressForm = {
  street: string;
  city: string;
  postcode: string;
  country: string;
};

const emptyAddress: AddressForm = {
  street: '',
  city: '',
  postcode: '',
  country: '',
};

const labelClass = 'mb-1.5 block text-sm text-dark/80';

const inputClass =
  'h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-dark outline-none focus:border-black';

const cardClass = 'rounded-xl border border-neutral-200 p-5 md:p-6';

const saveClass =
  'mx-auto mt-6 flex h-11 cursor-pointer items-center justify-center rounded-lg border-none bg-black px-8 text-sm text-white disabled:cursor-not-allowed disabled:opacity-60';

function readAddress(): AddressForm {
  if (typeof window === 'undefined') return emptyAddress;

  try {
    const raw = localStorage.getItem(ADDRESS_KEY);

    if (!raw) return emptyAddress;

    const parsed = JSON.parse(raw) as Partial<AddressForm>;

    return {
      street: typeof parsed.street === 'string' ? parsed.street : '',
      city: typeof parsed.city === 'string' ? parsed.city : '',
      postcode: typeof parsed.postcode === 'string' ? parsed.postcode : '',
      country: typeof parsed.country === 'string' ? parsed.country : '',
    };
  } catch {
    return emptyAddress;
  }
}

function AccountDetailsForm({
  profile,
  email,
  canSave,
  onNameChange,
}: {
  profile: AccountProfile;
  email: string;
  canSave: boolean;
  onNameChange?: (name: string) => void;
}) {
  const { t } = useTranslation();

  const [patchProfile, { isLoading }] = usePatchProfileMutation();

  const [form, setForm] = useState({
    first_name: profile.first_name ?? '',
    last_name: profile.last_name ?? '',
    phone: profile.phone ?? '',
  });

  const [address, setAddress] = useState<AddressForm>(() => readAddress());
  const [addressSaved, setAddressSaved] = useState(false);
  const [personalError, setPersonalError] = useState('');

  useEffect(() => {
    onNameChange?.([form.first_name, form.last_name].filter(Boolean).join(' ').trim());
  }, [form.first_name, form.last_name, onNameChange]);

  function updateField(name: 'first_name' | 'last_name' | 'phone', value: string) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function updateAddressField(name: keyof AddressForm, value: string) {
    setAddressSaved(false);

    setAddress((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function savePersonal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPersonalError('');

    try {
      const phone = form.phone.replace(/[^\d+]/g, '');

      await patchProfile({
        profile_id: profile.id,
        body: {
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          ...(phone ? { phone } : {}),
        },
      }).unwrap();
    } catch {
      setPersonalError(t.common.error);
    }
  }

  function saveAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      localStorage.setItem(ADDRESS_KEY, JSON.stringify(address));
      setAddressSaved(true);
    } catch {
      setAddressSaved(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <form className={cardClass} onSubmit={savePersonal}>
        <h2 className="m-0 mb-5 text-lg font-medium text-dark">{t.profile.personalDataTitle}</h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label>
            <span className={labelClass}>{t.profile.firstName}</span>
            <input
              className={inputClass}
              name="first_name"
              value={form.first_name}
              autoComplete="given-name"
              onChange={(event) => updateField('first_name', event.target.value)}
            />
          </label>

          <label>
            <span className={labelClass}>{t.profile.lastName}</span>
            <input
              className={inputClass}
              name="last_name"
              value={form.last_name}
              autoComplete="family-name"
              onChange={(event) => updateField('last_name', event.target.value)}
            />
          </label>

          <label>
            <span className={labelClass}>{t.profile.email}</span>
            <input className={inputClass} type="email" value={email} readOnly />
          </label>

          <label>
            <span className={labelClass}>{t.profile.phoneNumber}</span>
            <input
              className={inputClass}
              name="phone"
              type="tel"
              value={form.phone}
              autoComplete="tel"
              onChange={(event) => updateField('phone', event.target.value)}
            />
          </label>
        </div>

        {personalError ? <p className="mt-3 mb-0 text-sm text-[#C0392B]">{personalError}</p> : null}

        <button className={saveClass} type="submit" disabled={isLoading || !canSave}>
          {isLoading ? t.common.saving : t.profile.saveChanges}
        </button>
      </form>

      <form className={cardClass} onSubmit={saveAddress}>
        <h2 className="m-0 mb-5 text-lg font-medium text-dark">{t.address.address}</h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label>
            <span className={labelClass}>{t.address.streetAddress}</span>
            <input
              className={inputClass}
              value={address.street}
              autoComplete="street-address"
              onChange={(event) => updateAddressField('street', event.target.value)}
            />
          </label>

          <label>
            <span className={labelClass}>{t.address.city}</span>
            <input
              className={inputClass}
              value={address.city}
              autoComplete="address-level2"
              onChange={(event) => updateAddressField('city', event.target.value)}
            />
          </label>

          <label>
            <span className={labelClass}>{t.address.postcode}</span>
            <input
              className={inputClass}
              value={address.postcode}
              autoComplete="postal-code"
              onChange={(event) => updateAddressField('postcode', event.target.value)}
            />
          </label>

          <label>
            <span className={labelClass}>{t.address.country}</span>
            <input
              className={inputClass}
              value={address.country}
              autoComplete="country-name"
              onChange={(event) => updateAddressField('country', event.target.value)}
            />
          </label>
        </div>

        {addressSaved ? (
          <p className="mt-3 mb-0 text-center text-sm text-green-600">
            {t.common.saving === 'Saving...' ? 'Saved' : 'Saved'}
          </p>
        ) : null}

        <button className={saveClass} type="submit">
          {t.profile.saveChanges}
        </button>
      </form>

      <div className="flex flex-col gap-3 rounded-xl border border-[#DA000066] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="m-0 text-sm text-[#C0392B]">{t.profile.deleteAccountTitle}</p>

          <p className="mt-1 mb-0 max-w-xl text-sm text-[#9A9A97]">
            {t.profile.deleteAccountWarning}
          </p>
        </div>

        <button
          type="button"
          className="h-11 shrink-0 cursor-pointer rounded-lg border border-[#DA000066] bg-white px-4 text-sm text-[#C0392B]"
        >
          {t.profile.deleteAccountTitle}
        </button>
      </div>
    </div>
  );
}

export default function AccountDetails({
  onNameChange,
}: {
  onNameChange?: (name: string) => void;
}) {
  const { t } = useTranslation();
  const { token, authEmail } = useAuth();

  const { data, isLoading, isError } = useGetCurrentUserQuery(undefined, {
    skip: !token,
  });

  const profile = readAccountProfile(data);
  const email = profile?.user?.email || authEmail || '';

  if (isLoading) {
    return <p className="m-0 text-sm text-dark/70">{t.common.loading}</p>;
  }

  return (
    <AccountDetailsForm
      key={profile?.id ?? 'new'}
      profile={
        profile ?? {
          id: 0,
          first_name: '',
          last_name: '',
          phone: '',
        }
      }
      email={email}
      canSave={Boolean(profile) && !isError}
      onNameChange={onNameChange}
    />
  );
}
