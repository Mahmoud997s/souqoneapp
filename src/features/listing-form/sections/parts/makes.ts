import { resolveMakeLabel } from '../../../../utils/partMakes'

/** The names a buyer reads for the chosen brands. */
export const makeNames = (makes: readonly string[] = []) => makes.map((make) => resolveMakeLabel(make) ?? make)
