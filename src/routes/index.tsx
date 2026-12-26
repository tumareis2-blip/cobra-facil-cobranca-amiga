import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, CircleDollarSign, MessageCircle, ShieldCheck } from "lucide-react";
import { pageHead } from "@/lib/cobra";
import { WhatsAppIcon } from "@/components/cobra/whatsapp";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Cobra Fácil — menos cobrança, mais tranquilidade",
      "Organize clientes, vencimentos e recebimentos. Prepare suas mensagens de cobrança e envie pelo WhatsApp com sua chave Pix.",
    ),
  component: Sales,
});
function Sales() {
  return (
    <>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <main className="sales" id="conteudo">
        <nav className="sales-nav" aria-label="Navegação principal">
          <Link to="/" className="brand-name">
            Cobra Fácil<span style={{ color: "var(--accent)" }}>.</span>
          </Link>
          <div className="nav-links">
            <a href="#como-funciona">Como funciona</a>
            <a href="#plano">O plano</a>
            <Link to="/app" className="btn small">
              Entrar no app <ArrowRight size={16} style={{ marginLeft: 8 }} />
            </Link>
          </div>
        </nav>
        <section className="sales-intro">
          <div>
            <div className="eyebrow">Seu trabalho merece ser pago</div>
            <h1>
              Você faz o trabalho.
              <br />
              <span>A cobrança fica fácil.</span>
            </h1>
            <p className="lead">
              Chega de procurar valores em conversas e lembrar vencimentos de cabeça. Organize o que
              tem a receber e cobre sem aquele desconforto.
            </p>
            <div className="cta-group">
              <Link to="/app" className="btn primary">
                Quero organizar minhas cobranças <ArrowRight size={18} style={{ marginLeft: 10 }} />
              </Link>
            </div>
            <p className="fine">Feito para freelancers. Abre no celular, sem instalar.</p>
          </div>
          <div className="preview-stage" aria-label="Exemplo ilustrativo do Cobra Fácil">
            <div className="preview-top">
              <b>Cobra Fácil</b>
              <span>EXEMPLO DO APP</span>
            </div>
            <div className="tiles">
              <div className="tile">
                <div className="l">A receber</div>
                <div className="v">R$ 2.000,00</div>
              </div>
              <div className="tile bad">
                <div className="l">Atrasado</div>
                <div className="v">R$ 800,00</div>
              </div>
              <div className="tile good">
                <div className="l">Recebido</div>
                <div className="v">R$ 450,00</div>
              </div>
            </div>
            <div className="item">
              <div className="top">
                <div className="who">
                  <b>Marina Costa</b>
                  <span>Identidade visual</span>
                </div>
                <div className="amt">R$ 1.200,00</div>
              </div>
              <div className="meta">
                <span className="pill pendente">A vencer</span>
                <span>Seu próximo recebimento</span>
              </div>
              <div className="msg-panel">
                <h3>💬 Mensagem de cobrança</h3>
                <p className="message-preview">
                  Oi, Marina! Passando para lembrar da cobrança de "Identidade visual", no valor de
                  R$ 1.200,00.
                  <br />
                  <br />
                  Chave Pix: sua-chave@exemplo.com
                </p>
                <div className="btn wa">
                  <WhatsAppIcon />
                  Enviar no WhatsApp
                </div>
              </div>
            </div>
            <p className="fine" style={{ marginBottom: 0 }}>
              Tudo no lugar. A mensagem pronta. Você no controle.
            </p>
          </div>
        </section>
        <section id="como-funciona">
          <div className="section-head">
            <div className="eyebrow">Simples, do começo ao recebido</div>
            <h2>Menos planilha. Mais clareza.</h2>
          </div>
          <div className="benefits">
            <article className="card">
              <CircleDollarSign aria-hidden="true" />
              <h3>Saiba o que vai entrar</h3>
              <p>
                Cadastre cliente, serviço, valor e vencimento. Veja o que está a receber, atrasado e
                pago.
              </p>
            </article>
            <article className="card">
              <MessageCircle aria-hidden="true" />
              <h3>Cobre com as palavras certas</h3>
              <p>
                Uma mensagem pronta, com valor, data e Pix. Edite do seu jeito e envie pelo
                WhatsApp.
              </p>
            </article>
            <article className="card">
              <ShieldCheck aria-hidden="true" />
              <h3>Suas cobranças, só suas</h3>
              <p>
                Dados salvos na nuvem, separados por conta. O pagamento confirmado libera o acesso
                automaticamente, mantendo o controle do dono.
              </p>
            </article>
          </div>
        </section>
        <section id="plano" className="offer">
          <div>
            <div className="eyebrow">Um plano. Tudo organizado.</div>
            <h2 style={{ marginTop: 12 }}>Seu financeiro mais leve.</h2>
            <p>
              Para quem trabalha por conta própria e quer parar de perder o controle dos
              recebimentos.
            </p>
            <div className="price">
              R$ 29,90 <small>/ mês</small>
            </div>
            <p className="fine">Assinatura mensal. Cancele a renovação quando quiser.</p>
          </div>
          <div>
            <ul>
              {[
                "Controle de cobranças e vencimentos",
                "Mensagens editáveis para o WhatsApp",
                "Sua chave Pix nas mensagens",
                "Acesso no iPhone e no computador",
                "Dados pessoais salvos na nuvem",
              ].map((x) => (
                <li key={x}>
                  <Check aria-hidden="true" />
                  {x}
                </li>
              ))}
            </ul>
            <Link to="/assinatura" className="btn primary" style={{ width: "100%" }}>
              Assinar por R$ 29,90/mês <ArrowRight size={18} style={{ marginLeft: 8 }} />
            </Link>
            <p className="fine">
              Crie sua conta e conclua o pagamento para liberar o acesso.
              <br />
              Ao cancelar, mantenha acesso até o fim do período pago.
            </p>
          </div>
        </section>
        <section className="faq" aria-labelledby="faq-heading">
          <h2 id="faq-heading">Antes de começar</h2>
          <details>
            <summary>Preciso instalar no iPhone?</summary>
            <p>
              Não. O Cobra Fácil abre pelo Safari, em um endereço próprio. Entre na sua conta para
              acessar suas cobranças.
            </p>
          </details>
          <details>
            <summary>Ele envia cobranças sozinho?</summary>
            <p>
              Não. Você revisa a mensagem e toca em “Enviar no WhatsApp”. O WhatsApp abre para você
              escolher a conversa ou confirmar o envio.
            </p>
          </details>
          <details>
            <summary>Como consigo acesso?</summary>
            <p>
              Crie sua conta, confirme seu e-mail e assine o plano mensal. O pagamento confirmado
              libera o acesso automaticamente, salvo bloqueio do dono.
            </p>
          </details>
          <details>
            <summary>O Cobra Fácil recebe pagamentos?</summary>
            <p>
              Não. Ele organiza suas cobranças e inclui sua chave Pix na mensagem. Quando receber,
              marque a cobrança como paga. A assinatura mensal paga o acesso ao app; o recebimento
              dos seus clientes continua pela sua chave Pix.
            </p>
          </details>
        </section>
        <footer className="sales-footer">
          <span>Cobra Fácil · Seu trabalho em dia. Seus recebimentos também.</span>
          <Link to="/app">Acesso autorizado</Link>
        </footer>
      </main>
    </>
  );
}
