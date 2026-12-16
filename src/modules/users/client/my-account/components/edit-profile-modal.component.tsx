import { useEffect, useId, useRef, type ReactNode } from 'react'

import { createTranslator } from '#shared/i18n/index.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import { Button, Field, Input } from '#shared/ui/index.ts'
import { type UpdateMeInput, type UserDetail } from '../my-account.view-model.ts'
import { useEditProfileController, type RefusedTelephone } from './edit-profile-modal.controller.ts'
import {
  body as bodyClass,
  cancelButton,
  closeButton,
  dialog,
  errorBanner,
  fieldsCol,
  footer,
  header,
  saveWrap,
  title as titleClass,
} from './edit-profile-modal.css.ts'

const t = createTranslator(ptBR)

export type EditProfileModalProps = Readonly<{
  open: boolean
  me: UserDetail
  running: boolean
  errorTag: string | null
  /** Telefone que o servidor recusou no último envio. */
  refusedTelephone: RefusedTelephone | null
  onSave: (input: UpdateMeInput) => void
  onClose: () => void
}>

export function EditProfileModal(props: EditProfileModalProps): ReactNode {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const { name, email, telephone } = props.me
  const c = useEditProfileController({
    initial: { name, email, telephone },
    refusedTelephone: props.refusedTelephone,
    onSave: props.onSave,
  })
  const { reset } = c

  useEffect(() => {
    const el = ref.current
    if (el === null) return
    if (props.open && !el.open) {
      reset({ name, email, telephone })
      el.showModal()
    } else if (!props.open && el.open) {
      el.close()
    }
  }, [props.open, name, email, telephone, reset])

  return (
    <dialog
      ref={ref}
      className={dialog}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        props.onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) props.onClose()
      }}
    >
      <div className={header}>
        <h2 id={titleId} className={titleClass}>
          {t('users.account.edit.title')}
        </h2>
        <button
          type="button"
          className={closeButton}
          onClick={props.onClose}
          aria-label={t('users.form.cancel')}
        >
          ×
        </button>
      </div>

      {props.errorTag !== null ? (
        <div className={errorBanner} role="alert">
          {t(props.errorTag)}
        </div>
      ) : null}

      <div className={bodyClass}>
        <div className={fieldsCol}>
          <Field htmlFor="me-name" label={t('users.form.name')}>
            <Input
              id="me-name"
              value={c.state.name}
              onChange={(value) => {
                c.setField('name', value)
              }}
            />
          </Field>
          <Field htmlFor="me-cpf" label={t('users.form.cpf')}>
            <Input
              id="me-cpf"
              mask="cpf"
              value={props.me.cpf}
              disabled
              onChange={() => {
                /* read-only */
              }}
            />
          </Field>
          <Field htmlFor="me-email" label={t('users.form.email')}>
            <Input
              id="me-email"
              type="email"
              value={c.state.email}
              onChange={(value) => {
                c.setField('email', value)
              }}
            />
          </Field>
          <Field
            htmlFor="me-telephone"
            label={t('users.form.telephone')}
            error={c.telephoneError !== null ? t(`users.telephone.refusal.${c.telephoneError}`) : undefined}
          >
            <Input
              id="me-telephone"
              mask="phone"
              invalid={c.telephoneError !== null}
              value={c.state.telephone}
              onChange={(value) => {
                c.setField('telephone', value)
              }}
            />
          </Field>
        </div>
      </div>

      <div className={footer}>
        <button type="button" className={cancelButton} onClick={props.onClose}>
          {t('users.form.cancel')}
        </button>
        <div className={saveWrap}>
          <Button
            onClick={c.submit}
            disabled={!c.isComplete || props.running}
            loading={props.running}
            loadingLabel={t('users.detail.saving')}
          >
            {t('users.detail.save')}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
