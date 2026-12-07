# Guidelines de Testes

## Toda mudança de lógica tem teste
Código novo em `src/` deve vir acompanhado de `*.spec.ts` cobrindo caminho feliz, bordas e erros.

## Testes determinísticos
Sem rede em testes unitários. LLM, Weaviate e GitHub devem ser substituídos por fakes.

## Nomes descritivos
O nome do teste descreve o comportamento: "rejeita assinatura ausente", não "test 1".

## Asserções significativas
Evite testes sem `expect` ou que apenas verificam que "não lançou erro".
