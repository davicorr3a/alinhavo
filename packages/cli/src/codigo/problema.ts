export interface ProblemaDeCodigo {
  /** O requisito que o problema reprova, como "SEG-01". */
  requisito: string;
  arquivo: string;
  linha?: number;
  mensagem: string;
  pedidoDeCorrecao: string;
}
