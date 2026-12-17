import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'

import { createTranslator } from '#shared/i18n/index.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'

import { useAccountOptions } from '../account-options.binding.ts'
import { useApproverOptions } from '../approver-options.binding.ts'
import { useAttachmentFile } from '../attachment-preview.binding.ts'
import {
  useCategoryOptionsFromPlan,
  useCostCenterOptionsFromPlan,
  useSubcategoryOptionsFromPlan,
} from '../category-options.binding.ts'
import { ComposicaoSidebar } from '../components/composicao-sidebar.component.tsx'
import { DocumentBottombar, type DocumentBottombarMode } from '../components/document-bottombar.component.tsx'
import { DocumentForm } from '../components/document-form.component.tsx'
import { DocumentNoticeBanner } from '../components/document-notice.component.tsx'
import { DocumentPreview } from '../components/document-preview.component.tsx'
import { SupplierPicker } from '../components/supplier-picker.component.tsx'
import { useContractInheritance } from '../contract-inheritance.binding.ts'
import { contractLinkOf } from '../contract-link.view.ts'
import { useDocumentFormController } from '../document-form.controller.ts'
import {
  approvedBlockedMethods,
  approvedEditLocksFor,
  approvedLockReasonTag,
  canSaveDraft,
  editLocksFor,
  ocrReadFields,
  type DocumentReadingPatch,
  type OcrFieldKey,
} from '../document-form.view.ts'
import { approvedContextOf, documentModeOf, type DocumentMode } from '../document-mode.view.ts'
import {
  duplicateFileNotice,
  loadFailureNotice,
  rejectionNotice,
  unattachedFileNotice,
  type DocumentNotice,
} from '../document-notice.view.ts'
import type { DocumentContent } from '../document-payload.view.ts'
import { useDocumentPreview } from '../document-preview.binding.ts'
import { identityOfReading, mapReadingToPatch, matchPartnerByTaxId } from '../document-reading.view.ts'
import { useDuplicateNotice } from '../duplicate-notice.binding.ts'
import { useOcrPanelResize } from '../ocr-panel-resize.binding.ts'
import { useOpenedDocument } from '../opened-document.binding.ts'
import { usePartnerHydration } from '../partner-hydration.binding.ts'
import { usePartnersOptions } from '../partners-options.binding.ts'
import { usePlanoOrcamentarioOptions } from '../plano-options.binding.ts'
import { useProgramOptions } from '../program-options.binding.ts'
import { useDocumentReader } from '../reader/document-reader.binding.ts'
import { useDocumentSave } from '../save-document.binding.ts'
import { useSupplierPickerController } from '../supplier-picker.controller.ts'
import {
  body,
  crumb,
  formCol,
  resizeHandle,
  resizeHandleActive,
  scrollArea,
  screen,
  sidebarCol,
  topTitle,
  topbar,
  topbarBack,
  topbarClose,
} from './lancar-documento.css.ts'

const t = createTranslator(ptBR)

/** Barra de ações de cada modo. O rascunho reaberto tem as mesmas ações do documento novo. */
const BOTTOMBAR_MODES: Readonly<Record<DocumentMode, DocumentBottombarMode>> = {
  create: 'create',
  draft: 'create',
  edit: 'edit',
  approved: 'edit',
  view: 'view',
}

/** Propriedades da {@link LancarDocumentoPage}. Sem `documentId`, a tela abre um documento novo. */
export type LancarDocumentoPageProps = Readonly<{ documentId?: string }>

/** Tela Lançar Documento: cria, continua um rascunho, ajusta ou consulta um documento. */
export function LancarDocumentoPage({ documentId }: LancarDocumentoPageProps = {}): ReactNode {
  const navigate = useNavigate()
  const opened = useOpenedDocument(documentId)
  const { detail } = opened
  const mode = documentModeOf(documentId !== undefined, detail)
  const isComposing = mode === 'create' || mode === 'draft'
  const save = useDocumentSave(mode, detail)

  const ocrResize = useOcrPanelResize()
  const [ocrFile, setOcrFile] = useState<File | null>(null)
  const partners = usePartnersOptions()
  const reader = useDocumentReader(ocrFile)
  const readingMap = useMemo(
    () => (reader.reading === null ? null : mapReadingToPatch(reader.reading)),
    [reader.reading],
  )
  const readingPatch = useMemo<DocumentReadingPatch | null>(() => {
    if (readingMap === null || reader.reading === null) return null
    const supplierRef = matchPartnerByTaxId(partners, reader.reading.supplier.taxId)
    return supplierRef === null ? readingMap.patch : { ...readingMap.patch, supplierRef }
  }, [readingMap, partners, reader.reading])
  const controller = useDocumentFormController(opened.initialFields, readingPatch)
  const { fields } = controller

  const attachmentFile = useAttachmentFile(documentId, detail?.attachment ?? null, documentId !== undefined)
  const preview = useDocumentPreview(ocrFile ?? attachmentFile)
  const ocrFields = useMemo<ReadonlySet<OcrFieldKey>>(
    () =>
      new Set<OcrFieldKey>([
        ...ocrReadFields(opened.initialFields, ocrFile !== null),
        ...(readingMap?.ocrKeys ?? []),
      ]),
    [opened.initialFields, ocrFile, readingMap],
  )

  const picker = useSupplierPickerController()
  const selectedPartner = partners.find((p) => p.id === fields.supplierRef) ?? null
  const hydration = usePartnerHydration(fields.supplierRef, selectedPartner?.kind ?? null)
  const link = contractLinkOf(fields, hydration.contracts, detail)
  useContractInheritance({
    enabled: isComposing,
    link,
    saved: detail,
    apply: controller.hydrateCategorization,
  })

  const programOptions = useProgramOptions()
  const planoOptions = usePlanoOrcamentarioOptions()
  const costCenterOptions = useCostCenterOptionsFromPlan(fields.planoOrcamentario)
  const categoryOptions = useCategoryOptionsFromPlan(fields.planoOrcamentario, fields.costCenterRef)
  const subcategoryOptions = useSubcategoryOptionsFromPlan(fields.planoOrcamentario, fields.categoryRef)
  const approverOptions = useApproverOptions()
  const accountOptions = useAccountOptions(detail?.contaDebitoRef ?? null)

  const approved = mode === 'approved' && detail !== null ? approvedContextOf(detail) : null
  const locks =
    approved !== null
      ? approvedEditLocksFor(approved, fields.paymentMethod)
      : detail !== null && !isComposing
        ? editLocksFor(detail.status)
        : undefined

  const duplicate = useDuplicateNotice(
    mode === 'create' && readingPatch !== null ? identityOfReading(readingPatch) : null,
  )
  const notice: DocumentNotice | null =
    opened.loadError !== null
      ? loadFailureNotice(opened.loadError)
      : save.rejection !== null
        ? rejectionNotice(save.rejection, documentId ?? null)
        : duplicate !== null
          ? duplicateFileNotice(duplicate.existingDocumentId)
          : detail !== null && ocrFile !== null
            ? unattachedFileNotice()
            : null

  const content: DocumentContent = { fields, link, payeeKind: selectedPartner?.kind, saved: detail }

  const goToGrid = (): void => {
    void navigate({ to: '/financeiro/contas-a-pagar' })
  }

  const loadCurrentVersion = (): void => {
    void opened.reload().then(save.dismiss)
  }

  return (
    <div className={screen}>
      <header className={topbar}>
        <Link
          to="/financeiro/contas-a-pagar"
          className={topbarBack}
          aria-label={t('financial.create.backLabel')}
        >
          {t('financial.create.back')}
        </Link>
        <h1 className={topTitle}>{isComposing ? t('financial.create.title') : t('financial.edit.title')}</h1>
        <span className={crumb}>{t('financial.create.crumb')}</span>
        <Link
          to="/financeiro/contas-a-pagar"
          className={topbarClose}
          aria-label={t('financial.create.closeLabel')}
        >
          {t('financial.create.close')}
        </Link>
      </header>

      {notice === null ? null : (
        <DocumentNoticeBanner notice={notice} onReload={loadCurrentVersion} onBackToList={goToGrid} />
      )}

      {opened.loadError !== null ? null : (
        <>
          <div
            className={body}
            style={{ ['--ocr-col-width']: `${String(ocrResize.widthPx)}px` } as CSSProperties}
          >
            <DocumentPreview
              status={reader.status === 'reading' ? 'running' : 'idle'}
              fileName={ocrFile?.name ?? null}
              errorTag={null}
              preview={preview}
              allowReplace={mode === 'create'}
              onSelectFile={setOcrFile}
            />

            <div
              role="separator"
              aria-orientation="vertical"
              aria-label={t('financial.create.ocrResizeLabel')}
              aria-valuenow={ocrResize.widthPx}
              aria-valuemin={ocrResize.minPx}
              aria-valuemax={ocrResize.maxPx}
              tabIndex={0}
              className={`${resizeHandle} ${ocrResize.resizing ? resizeHandleActive : ''}`}
              onPointerDown={ocrResize.onHandlePointerDown}
              onKeyDown={ocrResize.onHandleKeyDown}
            />

            <div className={`${formCol} ${scrollArea}`}>
              <SupplierPicker
                selected={selectedPartner}
                options={partners}
                ocrRead={ocrFields.has('supplier')}
                open={picker.open}
                query={picker.query}
                disabled={!isComposing}
                onToggle={picker.toggle}
                onClose={picker.close}
                onQueryChange={picker.setQuery}
                onSelect={(id) => {
                  controller.setSupplier(id)
                  picker.close()
                }}
              />

              <DocumentForm
                fields={fields}
                hydration={hydration}
                ocrFields={ocrFields}
                locks={locks}
                lockReasons={
                  approved === null ? undefined : approvedLockReasonTag(approved, fields.paymentMethod)
                }
                blockedPaymentMethods={approved === null ? undefined : approvedBlockedMethods(approved)}
                onType={controller.setType}
                onPaymentMethod={controller.setPaymentMethod}
                onText={controller.setText}
                onRetention={controller.setRetention}
                onReformaTributaria={controller.setReformaTributaria}
                programOptions={programOptions}
                programValue={
                  fields.programRef !== '' ? fields.programRef : (link.inherited?.programRef ?? '')
                }
                onProgram={controller.setProgramRef}
                categoryValue={fields.categoryRef}
                onCategory={controller.setCategoryRef}
                subcategoryValue={fields.subcategoryRef}
                onSubcategory={controller.setSubcategoryRef}
                costCenterValue={fields.costCenterRef}
                onCostCenter={controller.setCostCenterRef}
                approverValue={fields.approverRef}
                onApprover={controller.setApproverRef}
                approverOptions={approverOptions}
                contaDebitoValue={fields.contaDebitoRef}
                onContaDebito={controller.setContaDebitoRef}
                contaDebitoOptions={accountOptions}
                centroCustoOptions={costCenterOptions}
                categoriaOptions={categoryOptions}
                subcategoriaOptions={subcategoryOptions}
                planoOptions={planoOptions}
                contract={link.contract}
                contracts={hydration.contracts}
                contractPickerOpen={controller.contractPickerOpen}
                onToggleContractPicker={controller.toggleContractPicker}
                onCloseContractPicker={controller.closeContractPicker}
                onSelectContract={(ref) => {
                  controller.setContractRef(ref)
                  controller.closeContractPicker()
                }}
                typeModalOpen={controller.typeModalOpen}
                onOpenTypeModal={controller.openTypeModal}
                onSelectType={(type) => {
                  controller.setType(type)
                  controller.closeTypeModal()
                }}
                onCloseTypeModal={controller.closeTypeModal}
                payModalOpen={controller.payModalOpen}
                onOpenPayModal={controller.openPayModal}
                onSelectPayment={(method) => {
                  controller.setPaymentMethod(method)
                  controller.closePayModal()
                }}
                onClosePayModal={controller.closePayModal}
              />
            </div>

            <aside className={`${sidebarCol} ${scrollArea}`}>
              <ComposicaoSidebar
                fields={fields}
                supplierName={selectedPartner?.name ?? ''}
                editable={isComposing}
                onText={controller.setText}
              />
            </aside>
          </div>

          <DocumentBottombar
            mode={BOTTOMBAR_MODES[mode]}
            onAddSupplier={() => {
              void navigate({
                to: '/parceiros/fornecedores/criar',
                search: { returnTo: '/financeiro/contas-a-pagar/lancar' },
              })
            }}
            onDiscard={documentId === undefined ? controller.reset : goToGrid}
            onSaveDraft={() => {
              save.saveDraft(content, ocrFile)
            }}
            onSubmit={() => {
              save.submit(content, ocrFile)
            }}
            canSaveDraft={canSaveDraft(fields)}
            canSubmit={save.canSubmit(fields)}
            running={save.running}
          />
        </>
      )}
    </div>
  )
}
