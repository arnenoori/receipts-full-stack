import '@tanstack/react-table'

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData, TValue> {
    /** Classes for every cell of the column, such as when to hide it */
    className?: string
  }
}
