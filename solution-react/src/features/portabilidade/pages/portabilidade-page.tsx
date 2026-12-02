import { useRef, useState, type SubmitEvent } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { OperationResult } from "@/features/portabilidade/components/operation-result";
import { AuthorizationStep } from "@/features/portabilidade/components/portabilidade-page/authorization-step";
import { DestinationAccountStep } from "@/features/portabilidade/components/portabilidade-page/destination-account-step";
import { InstallmentStep } from "@/features/portabilidade/components/portabilidade-page/installment-step";
import { StepGuidance } from "@/features/portabilidade/components/portabilidade-page/step-guidance";
import { StepHeading } from "@/features/portabilidade/components/portabilidade-page/step-heading";
import { StepIndicator } from "@/features/portabilidade/components/portabilidade-page/step-indicator";
import {
  type StepIndex,
  steps,
} from "@/features/portabilidade/components/portabilidade-page/steps";
import { useOperacoes } from "@/features/portabilidade/context";
import {
  central,
  elegivel,
  totalParcelas,
  type Destino,
  type Parcela,
} from "@/features/portabilidade/service";

export function PortabilidadePage() {
  const { operacoes, adicionar } = useOperacoes();
  const [step, setStep] = useState<StepIndex>(0);
  const [beneficiario, setBeneficiario] = useState("BEN001");
  const [convenio, setConvenio] = useState("CONV01");
  const [consentimento, setConsentimento] = useState(false);
  const [autorizacao, setAutorizacao] = useState("");
  const [parcelas, setParcelas] = useState<Parcela[]>([]);
  const [selecionadas, setSelecionadas] = useState<string[]>([]);
  const [conta, setConta] = useState<Destino>({
    banco: "",
    agencia: "",
    conta: "",
    tipo: "CORRENTE",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [protocolo, setProtocolo] = useState("");
  const lock = useRef(false);
  const chave = useRef("");
  const total = totalParcelas(parcelas, selecionadas);
  const operacao = operacoes.find((item) => item.protocolo === protocolo);

  async function autorizar(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !consentimento) return;

    lock.current = true;
    setBusy(true);
    setError("");

    try {
      const id = beneficiario.trim().toUpperCase();
      const result = await central.autorizar(id, convenio.trim().toUpperCase());
      const agenda = await central.agenda(id);

      setBeneficiario(id);
      setAutorizacao(result.autorizacaoId);
      setParcelas(agenda);
      setStep(1);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Não foi possível obter a autorização.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function solicitar(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !selecionadas.length || !autorizacao) return;

    lock.current = true;
    setBusy(true);
    setError("");
    if (!chave.current) chave.current = crypto.randomUUID();

    try {
      const result = await central.criar({
        beneficiarioId: beneficiario,
        parcelaIds: selecionadas,
        contaDestino: conta,
        chaveIdempotencia: chave.current,
      });

      adicionar({
        protocolo: result.protocolo,
        beneficiarioId: beneficiario,
        valor: total,
        quantidade: selecionadas.length,
        criadaEm: new Date().toISOString(),
        resultado: { status: "PENDENTE", retryAfter: 2 },
      });
      setProtocolo(result.protocolo);
      setStep(3);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Não foi possível solicitar a portabilidade.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function iniciarNovaPortabilidade() {
    setStep(0);
    setConsentimento(false);
    setAutorizacao("");
    setSelecionadas([]);
    setParcelas([]);
    setConta({ banco: "", agencia: "", conta: "", tipo: "CORRENTE" });
    setProtocolo("");
    setError("");
    chave.current = "";
  }

  function selecionarParcela(id: string) {
    setSelecionadas((previous) =>
      previous.includes(id) ? previous.filter((parcelaId) => parcelaId !== id) : [...previous, id],
    );
    chave.current = "";
  }

  function selecionarTodasParcelas(selecionarTodas: boolean) {
    setSelecionadas(
      selecionarTodas ? parcelas.filter(elegivel).map((parcela) => parcela.parcelaId) : [],
    );
    chave.current = "";
  }

  function atualizarConta(novaConta: Destino) {
    setConta(novaConta);
    chave.current = "";
  }

  function atualizarBeneficiario(id: string) {
    const novoId = id.toUpperCase();
    setBeneficiario(novoId);
  }

  return (
    <>
      <PageHeading />
      <section aria-labelledby="portabilidade-heading">
        <div className="section-heading">
          <div>
            <h2 id="portabilidade-heading">Nova portabilidade</h2>
            <p>Registre uma solicitação de transferência de parcelas.</p>
          </div>
          <span className="step-caption">
            Etapa {step + 1} de {steps.length}
          </span>
        </div>

        <StepIndicator currentStep={step} />

        <div className="flow-layout">
          <section className="flow-panel" aria-labelledby="current-step-heading">
            <StepHeading step={step} />
            {error && (
              <div className="error-message" role="alert">
                {error}
              </div>
            )}

            {step === 0 && (
              <AuthorizationStep
                beneficiary={beneficiario}
                agreement={convenio}
                consent={consentimento}
                busy={busy}
                onBeneficiaryChange={atualizarBeneficiario}
                onAgreementChange={setConvenio}
                onConsentChange={setConsentimento}
                onSubmit={autorizar}
              />
            )}
            {step === 1 && (
              <InstallmentStep
                beneficiary={beneficiario}
                installments={parcelas}
                selectedIds={selecionadas}
                total={total}
                onToggleInstallment={selecionarParcela}
                onToggleAll={selecionarTodasParcelas}
                onBack={() => {
                  setStep(0);
                  setError("");
                }}
                onContinue={() => setStep(2)}
              />
            )}
            {step === 2 && (
              <DestinationAccountStep
                beneficiary={beneficiario}
                account={conta}
                selectedCount={selecionadas.length}
                total={total}
                busy={busy}
                onAccountChange={atualizarConta}
                onBack={() => setStep(1)}
                onSubmit={solicitar}
              />
            )}
            {step === 3 && operacao && (
              <>
                <OperationResult operacao={operacao} />
                <div className="form-actions">
                  <span />
                  <Button variant="outline" onClick={iniciarNovaPortabilidade}>
                    Nova portabilidade
                    <ArrowRight />
                  </Button>
                </div>
              </>
            )}
          </section>

          <StepGuidance step={step} />
        </div>
      </section>
      <PageNote />
    </>
  );
}

function PageHeading() {
  return (
    <header className="page-heading">
      <div>
        <p className="eyebrow">GESTÃO DE CONVÊNIOS</p>
        <h1>Portabilidade</h1>
        <p className="page-description">Uma nova etapa para os seus recebimentos.</p>
      </div>
      <span className="heading-tag">
        <ShieldCheck size={15} />
        Central de Convênios
      </span>
    </header>
  );
}

function PageNote() {
  return (
    <div className="bottom-note">
      <ShieldCheck size={15} />
      <span>Dados de exemplo do desafio. Os valores e as datas seguem a agenda fornecida.</span>
    </div>
  );
}
