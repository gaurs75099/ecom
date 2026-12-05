import DeleteIcon from '@mui/icons-material/Delete';
import LockResetIcon from '@mui/icons-material/LockReset';
import PersonIcon from '@mui/icons-material/Person';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import SaveIcon from '@mui/icons-material/Save';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { changePassword, getProfile, updateProfile } from '../api/client.js';
import { FormAlert } from '../components/FormAlert.jsx';
import { FormField } from '../components/FormField.jsx';
import { PasswordInput } from '../components/PasswordInput.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getPasswordChecklist } from '../utils/passwordRules.js';

const RULE_KEYS = {
  len: 'ruleLen',
  space: 'ruleSpace',
  upper: 'ruleUpper',
  lower: 'ruleLower',
  digit: 'ruleDigit',
  special: 'ruleSpecial',
};

export function ProfilePage() {
  const { token, updateUser } = useAuth();
  const { t, lang } = useLanguage();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ totalOrders: 0, savedAddresses: 0, activeSessions: 0 });

  // Edit profile form
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileErrors, setProfileErrors] = useState({});
  const [profileAlert, setProfileAlert] = useState('');
  const previewRef = useRef('');

  // Change password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);
  const [passErrors, setPassErrors] = useState({});
  const [passAlert, setPassAlert] = useState('');

  useEffect(() => {
    previewRef.current = avatarPreview;
  }, [avatarPreview]);

  useEffect(() => {
    return () => {
      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');

    getProfile(token)
      .then((res) => {
        if (cancelled) return;
        const u = res.data.user;
        setProfile(u);
        setStats(res.data.stats);
        setName(u.name ?? '');
        setPhone(u.phone ?? '');
        setBio(u.bio ?? '');
        updateUser(u);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, lang, t]);

  function handleAvatarSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setRemoveAvatar(false);
    setProfileAlert('');
    event.target.value = '';
  }

  function handleRemoveAvatar() {
    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
      setAvatarPreview('');
    }
    setAvatarFile(null);
    setRemoveAvatar(true);
  }

  async function handleSaveProfile(event) {
    event.preventDefault();
    setProfileErrors({});
    setProfileAlert('');
    setSavingProfile(true);

    const formData = new FormData();
    formData.append('name', name);
    formData.append('phone', phone);
    formData.append('bio', bio);
    if (avatarFile) {
      formData.append('avatar', avatarFile);
    } else if (removeAvatar) {
      formData.append('removeAvatar', 'true');
    }

    try {
      const res = await updateProfile(token, formData);
      const updated = res.data.user;
      setProfile(updated);
      updateUser(updated);
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
        setAvatarPreview('');
      }
      setAvatarFile(null);
      setRemoveAvatar(false);
      showToast({ type: 'success', message: res.message });
    } catch (err) {
      setProfileErrors(err.fieldErrors ?? {});
      setProfileAlert(err.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(event) {
    event.preventDefault();
    setPassErrors({});
    setPassAlert('');
    setChangingPass(true);

    try {
      const res = await changePassword(token, {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast({ type: 'success', message: res.message });
    } catch (err) {
      setPassErrors(err.fieldErrors ?? {});
      setPassAlert(err.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : err.message);
    } finally {
      setChangingPass(false);
    }
  }

  if (loading) {
    return (
      <div className="catalog-shell">
        <Card variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
          <Typography color="text.secondary">{t('loading')}</Typography>
        </Card>
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div className="catalog-shell">
        <Alert severity="error">{loadError || t('NETWORK_ERROR')}</Alert>
      </div>
    );
  }

  const displayedAvatar = avatarPreview || (!removeAvatar ? profile.avatar?.url : '') || undefined;
  const dateLocale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const checklist = getPasswordChecklist(newPassword);

  return (
    <div className="catalog-shell">
      <Card variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2.5}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          justifyContent="space-between"
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Avatar
              src={displayedAvatar}
              alt={profile.name}
              sx={{ width: 76, height: 76, bgcolor: 'primary.main', fontSize: '2rem' }}
            >
              {!displayedAvatar && <PersonIcon sx={{ fontSize: 42 }} />}
            </Avatar>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <Typography variant="h5" fontWeight={800}>
                  {profile.name}
                </Typography>
                <Chip
                  size="small"
                  color={profile.role === 'admin' ? 'primary' : 'default'}
                  label={profile.role === 'admin' ? t('roleAdmin') : t('roleUser')}
                />
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {profile.email}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {t('memberSince', {
                  date: new Date(profile.createdAt).toLocaleDateString(dateLocale),
                })}
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={1.5} flexWrap="wrap">
            <Chip label={`${t('navOrders')}: ${stats.totalOrders}`} variant="outlined" />
            <Chip label={`${t('savedAddressesStat')}: ${stats.savedAddresses}`} variant="outlined" />
            <Chip label={`${t('statActiveSessions')}: ${stats.activeSessions}`} variant="outlined" />
          </Stack>
        </Stack>
      </Card>

      <div className="cart-layout">
        <Card variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
          <Typography variant="h6" fontWeight={750} mb={2}>
            {t('editProfileTitle')}
          </Typography>

          <form onSubmit={handleSaveProfile} noValidate>
            <Stack spacing={2}>
              <FormAlert type="error" message={profileAlert} />

              <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
                <Button
                  component="label"
                  variant="outlined"
                  size="small"
                  startIcon={<PhotoCameraIcon />}
                  disabled={savingProfile}
                >
                  {t('changePhotoButton')}
                  <input
                    type="file"
                    hidden
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleAvatarSelect}
                  />
                </Button>

                {displayedAvatar && (
                  <Button
                    type="button"
                    variant="outlined"
                    color="error"
                    size="small"
                    startIcon={<DeleteIcon />}
                    disabled={savingProfile}
                    onClick={handleRemoveAvatar}
                  >
                    {t('removePhotoButton')}
                  </Button>
                )}
              </Stack>

              <FormField
                id="profile-name"
                label={t('nameLabel')}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setProfileErrors((prev) => ({ ...prev, name: '' }));
                }}
                error={profileErrors.name}
                disabled={savingProfile}
              />

              <FormField
                id="profile-email"
                label={t('emailLabel')}
                value={profile.email}
                onChange={() => {}}
                disabled
              />

              <FormField
                id="profile-phone"
                label={t('phoneLabel')}
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                  setProfileErrors((prev) => ({ ...prev, phone: '' }));
                }}
                error={profileErrors.phone}
                placeholder="9876543210"
                disabled={savingProfile}
              />

              <FormField
                id="profile-bio"
                label={t('bioLabel')}
                value={bio}
                onChange={(e) => {
                  setBio(e.target.value);
                  setProfileErrors((prev) => ({ ...prev, bio: '' }));
                }}
                error={profileErrors.bio}
                placeholder={t('bioPlaceholder')}
                multiline
                rows={3}
                disabled={savingProfile}
              />

              <Box>
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<SaveIcon />}
                  disabled={savingProfile}
                >
                  {savingProfile ? t('savingProfile') : t('saveProfileButton')}
                </Button>
              </Box>
            </Stack>
          </form>
        </Card>

        <Card variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
          <Typography variant="h6" fontWeight={750} mb={2}>
            {t('changePasswordTitle')}
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <form onSubmit={handleChangePassword} noValidate>
            <Stack spacing={2}>
              <FormAlert type="error" message={passAlert} />

              <PasswordInput
                id="cp-current"
                label={t('currentPasswordLabel')}
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  setPassErrors((prev) => ({ ...prev, currentPassword: '' }));
                }}
                error={passErrors.currentPassword}
                autoComplete="current-password"
                disabled={changingPass}
              />

              <PasswordInput
                id="cp-new"
                label={t('newPasswordLabel')}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setPassErrors((prev) => ({ ...prev, newPassword: '' }));
                }}
                error={passErrors.newPassword}
                autoComplete="new-password"
                disabled={changingPass}
              />

              <ul className="hint-list" aria-label={t('passwordRulesLabel')}>
                {checklist.map((item) => (
                  <li key={item.id} className={item.met ? 'ok' : undefined}>
                    {t(RULE_KEYS[item.id])}
                  </li>
                ))}
              </ul>

              <PasswordInput
                id="cp-confirm"
                label={t('confirmPasswordLabel')}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setPassErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }}
                error={passErrors.confirmPassword}
                autoComplete="new-password"
                disabled={changingPass}
              />

              <Box>
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<LockResetIcon />}
                  disabled={changingPass}
                >
                  {changingPass ? t('changingPassword') : t('changePasswordButton')}
                </Button>
              </Box>
            </Stack>
          </form>
        </Card>
      </div>
    </div>
  );
}
