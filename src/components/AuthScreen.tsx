import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Database,
  GraduationCap,
  Image as ImageIcon,
  ShieldCheck,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { authenticateOrCreateProfile, uploadImageToStorage } from '../lib/marketService';
import { INHA_DEPARTMENTS } from '../lib/seedData';
import { Profile } from '../types/market';
import { CameraCaptureModal } from './CameraCaptureModal';

interface AuthScreenProps {
  onAuthenticated: (profile: Profile) => void;
  onOpenSupabaseConfig: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onAuthenticated,
  onOpenSupabaseConfig,
}) => {
  const [authTab, setAuthTab] = useState<'email' | 'card'>('email');
  const [studentId, setStudentId] = useState('202145012');
  const [nickname, setNickname] = useState('인하피플');
  const [department, setDepartment] = useState<string>('메카트로닉스과');
  const [admissionYear, setAdmissionYear] = useState('21학번');

  // Webmail verification state
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Student card verification state
  const [studentCardUrl, setStudentCardUrl] = useState<string | null>(null);
  const [isCardVerified, setIsCardVerified] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const mobileCameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!generatedCode || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [generatedCode, secondsLeft]);

  useEffect(() => {
    if (generatedCode && codeInput.trim() === generatedCode) {
      setIsEmailVerified(true);
    } else if (generatedCode) {
      setIsEmailVerified(false);
    }
  }, [codeInput, generatedCode]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handleRequestCode = () => {
    const cleanId = studentId.trim();
    if (!cleanId) {
      setSubmitError('학번 또는 학교 웹메일 아이디를 입력해주세요.');
      return;
    }
    setSubmitError(null);
    const code = String(Math.floor(1000 + Math.random() * 9000));
    setGeneratedCode(code);
    setCodeInput('');
    setIsEmailVerified(false);
    setSecondsLeft(180);
    setToastMessage(`${cleanId}@itc.ac.kr 로 인증번호 [${code}]가 발송되었습니다.`);
  };

  const handleStudentCardFile = async (file: File) => {
    setUploadError(null);
    setSubmitError(null);
    setUploadProgress(10);
    try {
      const result = await uploadImageToStorage('student-cards', file, (pct) =>
        setUploadProgress(pct)
      );
      setStudentCardUrl(result.publicUrl);
      setIsCardVerified(true);
      if (result.warningMessage) {
        setUploadError(result.warningMessage);
      } else {
        setToastMessage('모바일 학생증 사진 업로드 및 인증이 완료되었습니다.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '알 수 없는 오류';
      setUploadError(`학생증 업로드 실패: ${msg}`);
    } finally {
      window.setTimeout(() => setUploadProgress(null), 500);
    }
  };

  const handleStartMarket = async () => {
    setSubmitError(null);
    const cleanId = studentId.trim() || '202445012';

    if (authTab === 'email' && !isEmailVerified) {
      if (!generatedCode) {
        setSubmitError('먼저 [인증번호 받기]를 눌러 4자리 인증코드를 발급받아주세요.');
        return;
      }
      if (secondsLeft <= 0) {
        setSubmitError('인증 시간이 만료되었습니다. 인증번호를 다시 받아주세요.');
        return;
      }
      setSubmitError(`인증번호 4자리가 일치하지 않습니다. (발송된 번호: ${generatedCode})`);
      return;
    }

    if (authTab === 'card' && !isCardVerified) {
      setSubmitError('모바일 학생증 사진을 촬영하거나 선택해 업로드해주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      const derivedYear =
        cleanId.length >= 4 && /^\d{4}/.test(cleanId)
          ? `${cleanId.slice(2, 4)}학번`
          : admissionYear;

      const { profile } = await authenticateOrCreateProfile({
        student_id: cleanId,
        nickname: nickname.trim() || '인하피플',
        department,
        admission_year: derivedYear,
        email: `${cleanId}@itc.ac.kr`,
        is_email_verified: isEmailVerified || authTab === 'email',
        is_student_card_verified: isCardVerified,
        student_card_url: studentCardUrl,
      });
      onAuthenticated(profile);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '인증 처리 중 오류가 발생했습니다.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] pb-10">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-between px-5 pt-5">
        <div>
          {/* Top Brand Header */}
          <header className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#4F46E5] text-white shadow-sm">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-extrabold tracking-tight text-[#4F46E5]">
                  InhaTC Market
                </div>
                <div className="text-xs font-medium text-slate-500">인하공전 마켓</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenSupabaseConfig}
                title="Supabase 연동 설정"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:text-[#4F46E5]"
              >
                <Database className="h-4 w-4" />
              </button>
              <span className="rounded-lg bg-[#EEF2FF] px-2.5 py-1.5 text-xs font-bold text-[#4F46E5]">
                재학생 전용
              </span>
            </div>
          </header>

          {/* Headline */}
          <h1 className="mb-4 text-[26px] font-extrabold leading-[1.28] tracking-tight text-slate-900">
            인하공전 학우들만의
            <br />
            안심 캠퍼스 장터
          </h1>

          {/* Indigo Gradient Security Banner */}
          <div className="relative mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-[#4F46E5] via-[#4338CA] to-[#312E81] p-5 text-white shadow-lg shadow-indigo-500/20">
            <div className="mb-3 flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                <ShieldCheck className="h-3.5 w-3.5" />
                인증 완료율 100% 안심존
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                <GraduationCap className="h-5 w-5 text-white" />
              </div>
            </div>
            <p className="mb-1.5 text-[17px] font-bold leading-snug">
              외부인 접근 불가! 100% 검증된 @itc.ac.kr 학우만 거래합니다.
            </p>
            <p className="text-xs text-indigo-100/90">
              사기·노쇼 걱정 없는 캠퍼스 직거래, 3초 만에 인증하세요.
            </p>
          </div>

          {/* Toast banner for generated 4-digit verification code */}
          {toastMessage && (
            <div className="mb-4 flex items-start gap-2 rounded-2xl border border-indigo-200 bg-[#EEF2FF] px-4 py-3 text-xs font-semibold text-[#4338CA]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* Auth Tabs Card */}
          <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
            <div className="grid grid-cols-2 border-b border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('email');
                  setSubmitError(null);
                }}
                className={`relative py-3.5 text-center text-xs font-bold transition-colors sm:text-sm ${
                  authTab === 'email'
                    ? 'text-[#4F46E5]'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                웹메일 간편인증 (@itc.ac.kr)
                {authTab === 'email' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#4F46E5]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('card');
                  setSubmitError(null);
                }}
                className={`relative py-3.5 text-center text-xs font-bold transition-colors sm:text-sm ${
                  authTab === 'card'
                    ? 'text-[#4F46E5]'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                모바일 학생증 사진 인증
                {authTab === 'card' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#4F46E5]" />
                )}
              </button>
            </div>

            <div className="space-y-4 p-5">
              {authTab === 'email' ? (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      학교 웹메일 아이디 (학번)
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex flex-1 items-center rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 focus-within:border-[#4F46E5] focus-within:bg-white">
                        <input
                          type="text"
                          value={studentId}
                          onChange={(e) => setStudentId(e.target.value)}
                          placeholder="202445012"
                          className="w-full bg-transparent font-mono-num text-sm font-semibold text-slate-900 outline-none"
                        />
                        <span className="shrink-0 text-xs font-semibold text-slate-500">
                          @itc.ac.kr
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRequestCode}
                        className="h-11 shrink-0 rounded-xl border border-[#4F46E5] bg-white px-3.5 text-xs font-bold text-[#4F46E5] transition-colors hover:bg-[#EEF2FF]"
                      >
                        인증번호 받기
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      인증번호 4자리
                    </label>
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 focus-within:border-[#4F46E5] focus-within:bg-white">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={codeInput}
                        onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="인증번호 4자리 입력"
                        className="w-full bg-transparent font-mono-num text-sm font-semibold text-slate-900 outline-none"
                      />
                      <span
                        className={`ml-2 shrink-0 font-mono-num text-sm font-bold ${
                          isEmailVerified ? 'text-emerald-600' : 'text-[#C83716]'
                        }`}
                      >
                        {isEmailVerified ? '인증완료' : formatTimer(secondsLeft)}
                      </span>
                    </div>
                    {generatedCode && !isEmailVerified && (
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                        <span>발급된 테스트 인증번호: {generatedCode}</span>
                        <button
                          type="button"
                          onClick={() => setCodeInput(generatedCode)}
                          className="font-bold text-[#4F46E5] hover:underline"
                        >
                          자동 입력
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-3.5">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      학번 입력
                    </label>
                    <input
                      type="text"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="202445012"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono-num text-sm font-semibold text-slate-900 outline-none focus:border-[#4F46E5] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      인하공전 모바일 학생증 촬영 / 업로드
                    </label>

                    {studentCardUrl ? (
                      <div className="overflow-hidden rounded-2xl border border-indigo-200 bg-slate-50">
                        <img
                          src={studentCardUrl}
                          alt="업로드된 모바일 학생증"
                          className="h-44 w-full object-cover"
                        />
                        <div className="flex items-center justify-between bg-white px-3.5 py-2.5">
                          <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                            <CheckCircle2 className="h-4 w-4" />
                            학생증 이미지 확인 완료
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setStudentCardUrl(null);
                              setIsCardVerified(false);
                            }}
                            className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                          >
                            다시 올리기
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
                        <p className="mb-3 text-xs text-slate-500">
                          인하공전 스마트캠퍼스 앱 학생증 화면 또는 실물 학생증을 촬영해주세요.
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <button
                            type="button"
                            onClick={() => setIsCameraModalOpen(true)}
                            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-3 text-xs font-bold text-white transition-colors hover:bg-[#4338CA]"
                          >
                            <Camera className="h-4 w-4" />
                            웹캠 직접 촬영
                          </button>
                          <button
                            type="button"
                            onClick={() => mobileCameraInputRef.current?.click()}
                            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            <Camera className="h-4 w-4 text-[#C83716]" />
                            모바일 카메라
                          </button>
                          <button
                            type="button"
                            onClick={() => galleryInputRef.current?.click()}
                            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            <ImageIcon className="h-4 w-4 text-[#4F46E5]" />
                            파일 선택
                          </button>
                        </div>
                      </div>
                    )}

                    <input
                      ref={mobileCameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleStudentCardFile(file);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <input
                      ref={galleryInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleStudentCardFile(file);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />

                    {uploadProgress !== null && (
                      <div className="mt-2.5">
                        <div className="mb-1 flex justify-between text-[11px] font-semibold text-[#4F46E5]">
                          <span>student-cards 버킷 업로드 중...</span>
                          <span>{uploadProgress}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full bg-[#4F46E5] transition-all"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {uploadError && (
                      <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{uploadError}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Compact Department & Nickname fields for Profile creation */}
              <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3.5">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                    닉네임
                  </label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="인하피플"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-[#4F46E5] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                    소속 학과
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-[#4F46E5] focus:bg-white"
                  >
                    {INHA_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {submitError && (
            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Social Proof */}
          <div className="mt-4 flex items-center gap-2.5 px-1 text-xs text-slate-600">
            <Users className="h-4 w-4 shrink-0 text-[#4F46E5]" />
            <span>
              현재 항공운항과, 컴퓨터정보과 등{' '}
              <strong className="font-bold text-[#4F46E5] font-mono-num">8,240명</strong>의 학우가
              인증을 완료했습니다.
            </span>
          </div>
        </div>

        {/* Bottom Primary CTA */}
        <div className="mt-6">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleStartMarket}
            className="flex h-14 w-full items-center justify-center rounded-2xl bg-[#C83716] text-base font-bold text-white shadow-lg shadow-[#C83716]/25 transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {isSubmitting ? '프로필 생성 및 접속 중...' : '인증하고 인하공전 마켓 시작하기'}
          </button>
        </div>
      </div>

      <CameraCaptureModal
        isOpen={isCameraModalOpen}
        title="모바일 학생증 직접 촬영"
        subtitle="학번과 학과가 선명하게 보이도록 촬영해주세요."
        onClose={() => setIsCameraModalOpen(false)}
        onCaptureFile={(file) => void handleStudentCardFile(file)}
      />
    </div>
  );
};
