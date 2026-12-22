# Buildkey Performer

Monte uma performance para o seu teclado Yamaha MODX+ direto no navegador: arraste timbres de fábrica para os slots, acerte volume e região e envie pelo cabo USB.

**Abrir: [rpjuniordev.github.io/buildkey-performer](https://rpjuniordev.github.io/buildkey-performer/)**

> **Aviso de autoria:** Buildkey Performer © 2026 Ronaldo Jr (rpjuniordev). A versão oficial e gratuita
> está só em **[github.com/rpjuniordev/buildkey-performer](https://github.com/rpjuniordev/buildkey-performer)**. Se te cobraram pelo Buildkey Performer, você pagou por algo gratuito.

## O que precisa

- Google Chrome ou Microsoft Edge no computador. No iPhone e no iPad não funciona, porque o navegador de lá não conversa com MIDI.
- Cabo USB e o driver Yamaha Steinberg USB.
- No teclado, MIDI I/O Mode em Multi: [UTILITY] > [Settings] > [Advanced].

Testado em um Yamaha MODX6+. O MODX7+ e o MODX8+ usam o mesmo sistema, mas ainda não foram testados. No MODX e no MONTAGE também falta testar.

## Como funciona

- A página nunca salva nada no teclado: ela muda só o som que está aberto. Para guardar, use [STORE]. Se estiver editando um som, salve antes de enviar.
- De cada performance entra só a Parte 1. Reverb e Variation são comuns a todos os slots.
- Tudo roda no seu navegador. A montagem fica guardada só no seu aparelho.

## Mudar o código

O `index.html` é gerado. Edite os arquivos de `fonte/` e rode `python3 fonte/gerar.py` (só precisa do Python). O endereço do site e o do repositório ficam no começo de `fonte/gerar.py`.

## Apoie o Buildkey Performer

O Buildkey Performer é gratuito e sempre vai ser. Se ele te ajudou, você pode apoiar o desenvolvimento
com qualquer valor pelo Pix, no botão **Apoie o Buildkey Performer** (no alto da página) ou na tela
**Sobre**. É voluntário e não libera nenhuma função extra: é só um obrigado.

## Licença

Software livre sob a licença [GNU GPL v3.0](LICENSE). Quem distribuir, mesmo modificado, tem que manter os créditos e entregar o código-fonte sob a mesma licença. A fonte Poppins usa a licença SIL Open Font 1.1.

Projeto independente, sem vínculo com a Yamaha. Yamaha, MODX e MONTAGE são marcas dos seus donos.
