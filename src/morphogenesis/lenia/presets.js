/**
 * Lenia species presets — parameters and seed patterns from Chan's animals.json
 * (Bert Wang-Chak Chan, "Lenia — Biology of Artificial Life", 2019;
 * https://github.com/Chakazul/Lenia, MIT).
 *
 * Seeds are Chan's run-length encoding; decoded at hatch time.
 */

export const LENIA_PRESETS = [
  {
    "id": "orbium",
    "code": "O2u",
    "name": "Orbium unicaudatus",
    "R": 13,
    "T": 10,
    "m": 0.15,
    "s": 0.015,
    "kn": 1,
    "gn": 1,
    "rings": [
      1
    ],
    "cells": "7.MD6.qL$6.pKqEqFURpApBRAqQ$5.VqTrSsBrOpXpWpTpWpUpCrQ$4.CQrQsTsWsApITNPpGqGvL$3.IpIpWrOsGsBqXpJ4.LsFrL$A.DpKpSpJpDqOqUqSqE5.ExD$qL.pBpTT2.qCrGrVrWqM5.sTpP$.pGpWpD3.qUsMtItQtJ6.tL$.uFqGH3.pXtOuR2vFsK5.sM$.tUqL4.GuNwAwVxBwNpC4.qXpA$2.uH5.vBxGyEyMyHtW4.qIpL$2.wV5.tIyG3yOxQqW2.FqHpJ$2.tUS4.rM2yOyJyOyHtVpPMpFqNV$2.HsR4.pUxAyOxLxDxEuVrMqBqGqKJ$3.sLpE3.pEuNxHwRwGvUuLsHrCqTpR$3.TrMS2.pFsLvDvPvEuPtNsGrGqIP$4.pRqRpNpFpTrNtGtVtStGsMrNqNpF$5.pMqKqLqRrIsCsLsIrTrFqJpHE$6.RpSqJqPqVqWqRqKpRXE$8.OpBpIpJpFTK!"
  },
  {
    "id": "orbiumLong",
    "code": "O2b",
    "name": "Orbium bicaudatus",
    "R": 13,
    "T": 10,
    "m": 0.15,
    "s": 0.014,
    "kn": 1,
    "gn": 1,
    "rings": [
      1
    ],
    "cells": "13.pK$14.qV$6.VpA.MpEpKpITqV$4.BpPpNrIrEqDpWpOpLpUqNvT$4.IqRrNsPsKqHJ3.GqOuC$4.TrLsTrPrLpS6.uUD$3.SpWqNrBqLpRqPqE6.vA$2.FpTpMLpHqPqHrVsPrS5.qUqA$K.pCpRG.ErFsRsVuSuPqN4.CrR$pA.pTU3.rWuBuRvXwTwKpF4.rCH$.tPqHH3.qFvAwUwVyJyKwNL2.DqLR$.pGsGA4.vPxSyDxE2yOuHS.XqJT$2.xIE4.sCyHyOvLvRyFxCsGpVpXqGP$2.VsU4.DxQyOvVuSwDwQuBrMqSqCF$3.vG5.tEyKwVvIvKvMtVrXqTpM$4.sU4.qFvDwMvNuUuDsUrKqDO$4.qCrDJ2.pPsKuGuHtOsQrNqKpC$5.pTqTpVpNqFrJsGsKrVrDqFpFD$6.QqCqJqPqVqXqRqHpOTC$8.LWpFpEXPG!"
  },
  {
    "id": "parorbium",
    "code": "O4d",
    "name": "Parorbium dividuus",
    "R": 13,
    "T": 10,
    "m": 0.174,
    "s": 0.022,
    "kn": 1,
    "gn": 1,
    "rings": [
      1
    ],
    "cells": "37.G$37.pN$29.KXO5.WK$28.GpV2qP2pApBSG.tC$28.pLrGsGsKrOqB2qCqApLuX$21.F4.RpHqIsBtAsVrSpLpEpHpSqLuNsI$21.pW2.MpJpTpWpSrDrUrRqRA2.BUrLxM$16.A4.pJOPpSpWpKTJpIqLqSqMpR4.MyBpA$16.qW5.sXpTqFXB2.pCqPrOrTrK5.tOuL$6.LpAR7.rL5.vIqTpN4.VrSsXtNtJqS4.pOvO$5.BpPqKqIpORpFpL2pOpHqGsG4.vKrTO4.ItAuJvBvCuIE3.GuEX$5.AqSrWsFrOqBpXpSpRpTqHqKvV4.tHvL6.uEvSwOwVwJrR3.JsRqD$4.UpMrWtBsXrVpXQHCGTqJwSqN3.qFxL6.uMwXyAyHyEvHpO2.pBrWqF$qV2.pEpXqDrKsArUqRpA5.GtGwD4.xJ6.uCyC3yOyBsOpFQpWrPpV$rU.XqCpSVKqHqSqOpX6.HyAL3.vGqX5.tJ4yOyNuRrFqEqTrKpH$qJrWqBpTN2.qGrJrTrQqM6.uVsS3.sCtB4.DsTyDyOyIyFxPvEsL2rJqWN$.vQqPS3.rHsQtItKsU6.rDuE3.pJsRqHA2.pBsJwHxQxIwUwIuSsWrXrIqBB$.xIqL4.rTuAuWvEuVrL5.pNtJV2.AqQrLpWXpBqCsCuM2vUvNuUtTsQrSqPX$.wJsL4.rKvGwJwWwTvDX4.pJsFpH3.MqIqWqNqJqXrXtGuCuHuAtMsQrVqVpMD$.sXvC4.qTwLxTyGyHxVsL4.pTrJpB4.IpLqIqTrErRsFsNsQsOsErNqQpPK$.pAwE4.qLxM4yOvRqNIAWqJqPM6.LpFpVqNqXrGrIrDqRqEpIK$2.vCqE3.qJwT4yOxEsXqHpRqDqRpRA8.EPpFpMpOpMpFPD$2.sBsKM2.qKvO2yOyCxVwSuArUrAqUqIQ12.BEC$2.VsOqSpCpBqSuEwXxJwWwOvOtVsIrMqQpI$3.qJrQqUqJrFtBuXvRvQvFuKtEsCrDpRH$3.HqLrJrIrOsMtM2uCtQtAsErGqCO$4.KqBrArKrUsFsLsMsFrQqXqBT$5.FpHqFqQrBrErCqSqJpPQ$7.KpApLpPpOpJUJ$10.2D!"
  },
  {
    "id": "gyrorbium",
    "code": "OG2g",
    "name": "Gyrorbium gyrans",
    "R": 13,
    "T": 10,
    "m": 0.156,
    "s": 0.0224,
    "kn": 1,
    "gn": 1,
    "rings": [
      1
    ],
    "cells": "10.EL2QLE$7.TpU2qHqCpXpUpNpFL$4.JrVtTuKuPuKtLrXqTqHqCpPpDG$3.qWtDqRpKqEsMuXvBtGrApXpUpSpIO$2.rQrN4.pAuAvRtTrIpUpIpKpFO$.pSsM6.tJwFuNsPsFrVpPpDL$.uFB6.tJ2yO2yLyOyDsKL$pDuC6.pFxW3yOwIwD2xPqH$rNtV5.EsMxCyIyOwXtJsMtJwFuX$sHuSV3.EpDvOwFxEwQsRqR2qHsFvWE$rQvJsWpPQpKpSqCvEvBuCpD3.BpDtGrQ$pXuKvMuPtLsWsCrIuCtBrS6.qWrQ$EsKvEwXyBwLtVrVsCrDqH6.pXrG$.qHtVxJyOwQrQpNqJpPV6.qJqE$.JsUxMyOrX10.pFqRJ$2.rQxPwIpI9.pKqJT$2.qJxEuPpKB7.qCpP$2.EvOvMpPO5.TrGqH$3.sCyOqEpIOEBOqHqEsRtG$4.xMsMqJqCpXqJqRpIqOuCtBsF$5.xPrAqTqMpSE.rSsMrLqRqHV.TpS$6.vErDE2.VpPB$7.pIrNqHpKQ!"
  },
  {
    "id": "scutium",
    "code": "S1s",
    "name": "Scutium solidus",
    "R": 13,
    "T": 10,
    "m": 0.29,
    "s": 0.045,
    "kn": 1,
    "gn": 1,
    "rings": [
      1
    ],
    "cells": "5.pGQ$6.sUsDqRR$4.VpXrJwKvNtXrW$2.ApVrGrWsIwKyOyDwTuNO$2.qArOrIqIpPpTxH2yOyIvKqG$rVpIrNrJpH4.xP3yOvFqWA$sKvNsKqE5.pI4yOuHqPC$sNxBuMpD5.JuN3yOwXsUpN$sGxFyOT5.pCtIyF3yOuKqUH$rPwXyOxT5.qKtSxS3yOvIrQT$pQwK2yOtWXJXqHsGuWxW3yOvPsApC$.vQ3yOuVsLsGsXuMwOyK3yOvHrVpC$.rKyK3yOxEwBwCwXyE3yOxQuMrJU$.WvC5yOyM5yOwFtJqOL$2.rVwO9yOwWuMsApOC$2.pLtBwK6yOyJwQuTsQqLP$3.qHsWvEwUxTyCxRwWvRuGsNqSpA$3.HqBrUtHuGuPuLtVsXrSqIXB$4.DpDqEqW2rIqWqGpJN$6.ENTUPHA!"
  },
  {
    "id": "gyropteron",
    "code": "PG1a",
    "name": "Gyropteron arcus",
    "R": 13,
    "T": 10,
    "m": 0.283,
    "s": 0.0481,
    "kn": 1,
    "gn": 1,
    "rings": [
      1
    ],
    "cells": "8.O2pATKA$7.pLqSrMrSrPrCqHpGH$6.pIrOtHuKvAvCuRtUsOqTpB$5.qXtSvWxNyFyL2yOxSwKuLsApMA$3.rJuFvUxBxXyM6yOxSvJsIpJ$2.qOtKvOxGyH9yOxQvErRU$.pCsJvDxGyL2yOwVvBuTvBvNwJxHyCyDwVtXqKE$.qXuEwTxBuBqR2.OpRqUrArPtDvHxBxIvLrXW$pDsRqDrMrIpH4.JpNqLqJqWsUvPxDwGtEpRA$pQ.qHrKqGD5.XqDqRqTsAuTwVwPtUqHE$.GqMrFpN6.XqFrLrRsQvDxDwWuFqPI$.IqNrCpO5.ApMqUsHtNuRwPxTxCuFqPJ$2.qDrGqHJ4.VqNsFuBwIyB2yOxAtUqKI$2.pIrBrGpTF2.UqWtDvKxL4yOwLtEpXF$2.CqGrTrWqXtXvGwVyE6yOyBvKsEpLC$3.pArPyE11yOwLtWrCW$4.sGwOxWyM7yOyBwKuMsGqAJ$4.rDtKvKwRtMwC4yOxDvPuCsKqPpAA$9.GvByOxUwEuRtGrUqMpFE$10.rCtUuItMsEqVpUXE$10.pTrFrHqNpQVIA$10.C2MGB!"
  },
  {
    "id": "helicium",
    "code": "H3s",
    "name": "Helicium solidus",
    "R": 13,
    "T": 10,
    "m": 0.35,
    "s": 0.06,
    "kn": 1,
    "gn": 1,
    "rings": [
      1
    ],
    "cells": "9.BG2LID$7.GXpSqIqOqMqFpRpEPE$5.DXqGrOsOtEtHtEsUsKrXrJqPpRTC$4.JpPrKtFuQvMvUvWvX2wAvVvMuRtLrUqCO$3.KqBsEuMwJxNyByI6yOyHwKuErUpRH$2.FpXsKvDxO11yOxIuLrUpRI$2.pKsBvCyE12yOwDtCqQWB9.O$.KrBuHxV4yOyM2yGyM4yOyCuRsNrLpUA9.pEqKpHF$.pKsSwO4yOyFwXwGwJxCyC8yOxOuHrPpWpARNLG2.tArSqLpKXB$.qMuI5yOwEuHtRtWuRwBxO9yOxHuMsTrVrKrBqRqKpWtFuFsSrJqOqM$.rJvO4yOxLtJrQrGrLsGtKvAwWyI7yOyGvSuAsSsBrQ2rOrNsEwNuWtJsHrVpA$BrXwK4yOvKqOpDQVpLqMrVtNvNxFyG2yOwMvGuOtQsLrGqEpLpFpIqArBrWyGwWvHuAtJrC$.sCwRyK3yOtLB5.JpNrBsOtS3.BOSMD5.QqKyCyHxAvPuTsXQ$.rSwJxVyL2yOsP25.JvQyOyGxBwEuMqC$.qXvMwVxT2yOtO26.tP2yOyBxHvQrC$.pTuFvPwNxVyOvWX14.pPpB9.tH3yOyCwHrQ$.HsNuFvBwLxXyBrEpLLB.CJXpRqFqEpOUpJvUwBuPsVrDpQL4.pCuN3yOyNwJrU$2.qNsRtIuQwHxSrVrMqVqKqJqTrPsUuKwGyG5yOyDwSuUtArMqKpTpPqDrSwO4yOvVrN$2.JrGrOsQuEvSrPrDrKrPrVsHtBuFwF9yOxQvVuHtCsIsDsRuPyH4yOuVqU$3.pUpWqQrWtJsNpApNpVqEqLqSrNtAvQ9yOyCwRvMuSuQvJxG4yOxOtMpV$4.GRpQqWsD8.pCrDtRwFyByOyHyG3yOyIxQ2xDxT5yOvLrVU$7.LpMP9.ASqJsPvN6yOyMyN5yOwPtEqEB$19.FpLrNuFxH12yOwUtUrAS$19.MqDsKvAxP10yOyDwGtTrGpE$19.GpPrOtSvRxGyFyOyLyDxTxNxKxDwLvCtDqXpEB$20.GpJqSsDtEtUuHuNuRuVuXuUuKtKrWqGUA$22.FUpNqFqUrJrVsFsHsCrJqJpFH$25.FPpBpL2pQpJUG$28.ACB!"
  },
  {
    "id": "echinium",
    "code": "3Es",
    "name": "Echinium solidus",
    "R": 18,
    "T": 10,
    "m": 0.226,
    "s": 0.0272,
    "kn": 1,
    "gn": 1,
    "rings": [
      0.75,
      1,
      0.5
    ],
    "cells": "18.EIC$17.qRvEwOuQpN$17.vK3yOsN$17.wT3yOtV$10.UrArKpSG2.4yOxSV$9.UxH3yOtDpLuI5yOuFpLDAJqOpW$10.5yOvQ2yO2yN3yOyHwQwWyGyOwMpR$9.qE8yOrPxH9yOsW$9.pG7yOsF.xW9yOtC$9.uF2yOtSuHyM2yO2.xJ4yOyB2yOyFuA$6.rRrIQ3yO2.tPyIyC2.sKxL2yOwBtR2yOrA$5.wJ5yOvM3.rM4.TsTtN.sM2yO$5.yL5yOvN12.3yOpGE$5.wO5yOxL11.uU3yOwKuApP$5.uK2yOyJwWwV11.S6yOxHpE$5.uG2yO14.rBvRxQyK4yOtE$5.vA2yO16.pXuH4yOtT$3.PIvNyNyOC16.rL3yOxU$2.sCwHwUxN2yOqV16.3yOtK$2.6yOqN14.rJ3yOuR$.rJyC3yOyKxE14.pG4yO$2.vO2yOsS16.tP4yOqV$2.tC2yOU17.xN4yOpV$2.pExMyOwCpR16.uK4yOrI$2.EwX3yOtAF14.4yOyL$2.vN5yOqF11.qPtMxC2yOwFqU$.tC6yO11.qQ3yOyLvC$.5yOwPJ11.wE3yOvO$sE4yOuIpA12.pU3yOsQ$sGxM4yOtOtGuArGE3.CuPrUG2.xV2yOxUpI$qHvDvEuCvNyM4yOuGpC2.yM2yOvQrSrF4yOpH$.L3.vE5yOuKG.yJ8yOyN$5.vG6yOrJpIwV3yOyJwVwDuNuL$5.2yOyExU4yOwKxC3yOvJU$5.2yOpXvC2yOxFyE5yOrS$5.xTyOuC2yOuT.qOxO4yOG$5.sRyB2yOxK3.tK4yO$6.qItMtG4.qBwQxOwV$13.pItMrV!"
  },
  {
    "id": "hydrogeminium",
    "code": "3GH2s",
    "name": "Hydrogeminium saliens",
    "R": 27,
    "T": 10,
    "m": 0.28,
    "s": 0.042,
    "kn": 1,
    "gn": 1,
    "rings": [
      0.9166666666666666,
      0.9166666666666666,
      1
    ],
    "cells": "53.BD2ECA$49.CSpNqDqMqS2qVqOqBpJQE$48.QqCrRuCvQwKwPwMwCvJuKtFrTqJpDF$46.BpDqTvK10yOxAuPsGqEO$45.KpTtS14yOxItTqTQ$43.IpXtI18yOuQqRK$41.GrBvL21yOuTqEE$40.qGvH24yOuLpOB$38.JsT27yOtVpGA$37.pOwD29yOtHpFB$36.qR32yOsSpHC$35.sK33yOxUsFpGB$33.qKwD35yOwGrMU$31.WuF13yOwCtJtFvLxS20yOuGqIF$31.uW13yOtJ4.sVxGyN18yOxFsBW$30.qD12yOxI7.sCwMxUyDyGyL15yOtTpUA$30.rV9yOuG11.NsDsEsAtJwDyJ13yOvIqRF$30.uX7yOtX18.pAvN13yOwOrLL$29.rQ8yO20.rPxX12yOxKsAQ$28.qA8yOvL20.pGxK12yOxVsFS$27.BxX8yON20.pGxL12yOyAsDS$27.vV8yOvB21.qNxO12yOxVrSO$26.tEyN8yOpX21.qRxH12yOxKrGI$25.pTxV8yOrJ23.vSyK11yOwPqPC$25.tHyI7yOqU24.rDxD11yOvGpW$24.qPvX7yOrH26.tTyD10yOtBpD$23.qRuM8yOH26.pIxG9yOxCrEI$22.rJvC9yO28.wW9yOsGpJ$20.qDsWwE10yOG26.pXxV8yOtXpRD$18.sGwEyF12yOsN26.uS8yOwFpQF$16.qEyG15yOyKK24.uB9yOqCF$15.sLyL17yOrU23.pV9yOtHL$14.tFyN13yOvUwP3yOuC23.10yOpP$11.WqXuR14yOtTqTrVvO2yOtP23.9yOsSA$10.tCxE15yOxKrOSpPtDwOxJsH22.wS8yOxFpA$9.uI17yOvSrDTpPsTvVwLsB22.9yOqP$8.sR11yOwUuMvIxM2yOxEtWqVpNqRtTwSxJtP21.vC8yOrW$7.qNyK10yOqS5.pTrPqPpKpJrGuQxWyOwP17.EQuWyJ8yOsU$6.HxM10yO12.pFtLxT2yOvKpV13.pQtR11yOtGD$6.wQyD8yOqU15.pDwJ2yOwVvHvRxGxCuKN5.BrO12yOtEF$5.wCxOyK6yOrMpE17.rByNyOxHwHxB4yOsG3.HsE12yOtMA$4.vDxEyD5yOuJpGD19.vFwBvCuGvCxX20yOvJ$3.qBwKxUyL5yOpNA20.rIsQrVqXrQuT19yOyHpK$3.uWxGyH5yOtDP21.QqJpUVpHsJyA18yOrO$2.rRvXxTyN5yOsIH22.qCqGpPqBtC15yOyNxEvIrK$2.tQwOyE6yOrXF22.rTtGtRuTxX13yOwXrXpC$.MuFwWyI5yOyArTG21.PuNxS15yOtFF$.qPuKxByK5yOxBrSI22.xA12yOyNyKvXpI$.qUuKxByL5yOwMrUM22.yG11yOxSvMrD$.qVuIwWyJ5yOwOsDS22.yE9yOwMtBqF$.qWuFwSyG5yOxHsRpE22.xX8yOvWrXJ$.rAuDwOyD6yOtPpRB21.yC7yOwArSA$.rEuCwKxX6yOuVqOI21.yI6yOyIsK$DrJuCwHxTyN5yOwMrUpCB19.wA7yOvUpC$HrMuDwGxRyL5yOyKtKqHOA17.vO8yOsI$ErKuCwDxOyK6yOvDrVpRL16.qB8yOxK$.rBtTvVxJyH6yOxAtRrHpNK14.pO8yOyMpJ$.qJtFvKxAyC7yOvWtLrKpRM12.V8yOyNqU$.pLsJuQwKxQyK7yOwLuGsFqJpBH9.GsB7yOyNqR$.KrItRvNxAyByN8yOwGtXsBqOpOWLEA2.AJpX7yOxCpS$2.qDsNuLwAxHyF10yOwSuRtHsIrRrFqUqLqGqLrI8yOqX$2.WrHtFuUwHxMyH11yOxSwVwPwTxA11yOvMH$3.qArWtOvCwMxPyJ26yOsD$3.VqPsGtTvGwPxRyJ24yOtC$4.pLqXsKtWvJwQxQyHyN20yOyJqE$4.HpQrBsMtXvIwNxKyAyHyLyN12yOyNyJyDxRuA$5.IpNqVsItTvBwCwVxJxRxWyDyIyM7yOyMyHxXxLwQpL$7.pAqJrUtFuJvGvWwIwPwWxFxOxXyGyJ2yLyIyExUxJwQvP$8.CpKqUsCtCtUuJuRvBvJvSwFwPwWxDxExBwRwCvDpL$11.pDqGrDrTsEsMsTtDtNtXuIuOuQuJtRI$14.PpCpJpOpTqBqIqOqRU!"
  },
  {
    "id": "gyrogeminium",
    "code": "2GG2g",
    "name": "Gyrogeminium gyrans",
    "R": 18,
    "T": 10,
    "m": 0.32,
    "s": 0.05,
    "kn": 1,
    "gn": 1,
    "rings": [
      0.75,
      1
    ],
    "cells": "19.DFIL2MKHEB$15.AFNUpFpMpQpRpPpLpFVOHC$13.CKVpKqAqNqXrFrHrFqWqMqBpNpCQIC$11.AJXpQqKrGrWsMsTsVsTsLsBrLqVqHpTpHVMFB$10.ESpNqLrLsKtHtWuIuMuKuDtQtBsLrVrIqUqIpVpJpAOGB$9.IpCqCrFsJtLuMvGvS2vXvSvIuTuFtQtEsRsGrTrIqUqHpTpHUMFCB$8.LpKqOrUtEuKvPwLxAxIxMxKxCwOwBvOvDuRuHtWtMtCsPsDrOrBqOqGqBpWpV2pUpSpQpOpLpIpEXRKEA$7.NpRrBsKtVvHwOxOyE4yOyKxXxMxCwQwGvVvOvFuVuMuCtStLtHtItLtO2tQtPtLtFsXsRsKsDrSrHqQpXpGOD$6.MpVrLsXuMwBxM10yOyNyBxOxGwXwSwOwK2wHwLwQwWxBxE2xGxExCwXwTwPwLwEvQvBuEtDsAqUpRRC$5.HpWrStLvDwSyG13yOyLyDyAyByEyK18yOyDwUvLtVsHqSpJJ$4.ApPrTtUvQxI42yOxAvFtHrLpTN$4.pBrOuAwBxU5yOyLyN17yOyNyJ2yFyIyL14yOxTvUtSrSpWN$3.DqWtUwHyH4yOyJxXxWyEyL6yOyNyLyJyIyJ2yLyIxQwGvOvWwDwOxCxMxUyByGyL11yOxXvWtRrOpRJ$3.pRtFwEyN4yOyExGwTxBxPyCyJyKyLyKyJyGyCxX3xWxVxNvNtFsAsDsOtGuBuRvGvQwBwKwVxIxSyCyHyL7yOxOvLtFrApEC$2.ArVvPyN4yOyHwS2vNwDwWxMxTxUxTxQxNxKxJxI2xJxHwTuFrApARXpLqFqWrNsAsJsStFtTuLvDvTwJxAxOyDyM5yOwRuMsGqDN$2.pSuIyB5yOwSuNtTuIvFwCwPwSwRwOwKwIwJwOwUwXwWwJtWpX7.GOWpHpTqJrCrXtBuGvMwQxQyI5yOxNvItCqWpCB$2.sAwU5yOxOuLsHsLtHuHvBvKvJvFvAuVuWvGvVwKwQwHuKqB14.KpXrStQvKwVxWyM5yOyCvUtOrKpLE$.QuL6yOvLrRqKrKsItItVuAtTtNtHtGtMuHvJwFwHvEqX16.pUsJuRwPxUyL7yOwEtUrPpQH$.qSwU5yOyAsRpKXqIrIsFsNsLsErUrOrPsFtNvDwCvPsK16.FrJuHwOyB9yOwPuCrRpRI$.sV6yOwCqB2.pHqIrArDqUqLqBpUpWrAtEvGvXuKpF16.qHtNwFyA10yOxJuMrVpRH$.uSyN5yOtQA2.LpJpSpNpERIDKqJtIvSvVsJ16.RsDuWxDyK10yOyJvEsFpSG$pCwJyI5yOrO4.QMB5.qHuFwVvXqS16.qCsUvExEyK11yOvUsNpUF$qKxHyByK3yOyMqB4.E7.qTwByOwHpGDB14.qGsMuOwNyB11yOwJsVpWF$rMwTxOyDyL2yOxDXC.CFB7.sH2yOwXpTpEUPG12.pNrMtLvMxJyK10yOwQtApWD$sIwGxBxQyF2yOvXpIKHNQF7.vC2yOxMrRqXqMqBpKO11.IqGsGuLwQyE10yOwPsVpSC$tBvPwLxDxTyKyOvCqApBWpDpCK6.EyN2yOxMtKsRsFrRrCqEW11.pGrOuGwVyM10yOwDsJpK$tNvAvTwNxIyFyOuMqSpVpRpVpPSA5.rF3yOwOuCtJsRsCrSrKqPpGC4.DLG2.pUsSwAyK11yOvDrOW$tJuJvDvVwRxRyMuArJqRqNqPqEpGJ3.AXuMyOyMyGuTtNsPrQrAqTrBrKrDpVSKTpVrCrMqVqBrNuCxI12yOxDtOqMJ$sStQuLvFwBxDyEtNrVrKrHrFqVqBpENKLpDqTwTyJxMwWsUrXqUpSpCpBpNqNrNrSrGrErXtCtUuDuAvX14yOxPuPrRpGA$sDtAtSuMvJwKxMsXrWrTrSrQrHqSqEpQpOpVqRsCxIxCvTvCqUpXR4.WqMrXsRtDtPtUtXuNvJ10yOyDwJwBwKvQtXrUpSH$rLsItCtTuPvOwQsHrMrPrRrQrJrBqUqQqRqXrLrXwHvItVsQP7.pCrEsRtJtGsMsGtFvByK8yOuEqSqRrFrPrKqNpII$qTrPsJtDtUuRvSrNqRqXrDrCqX3qT2qUqXqWuMtNsAqB9.pUrTsJrKpVpNqTtTxDxXyJ5yOsKpVpBOK2LGA$qEqXrPsItCtVuTqTpQpXqEqDqBpX3qBpXpTpLsLrUqG11.pVqAH3.rLuUwCxAxTyJ2yOrAUE$pKqFqWrNsGtAtUpVOVpCpBXW2XVSLAqGqHP17.ArJsUuCvJwOwRqL$RpLqEqUrKsEsVpB12.AT20.CpIqMrDqK$ASpJqCqPrGrXI$2.PpGpUqJrA$3.LpBpLqB$4.EOpC$6.D!"
  },
  {
    "id": "catenoctenium",
    "code": "3CtN+m",
    "name": "Catenoctenium monospirae",
    "R": 18,
    "T": 10,
    "m": 0.277,
    "s": 0.0386,
    "kn": 1,
    "gn": 1,
    "rings": [
      1,
      1,
      1
    ],
    "cells": "54.qQsKtXvDvNwCxGuOP$52.pPuNxGyM6yOvSpN$52.uJyB9yOuUpV$51.sByG11yOuSqQ$50.sCxH13yOvWrXG$48.RsXxA15yOwJsBA$47.OtCvTyE16yOuWpL$47.qNvBxI17yOwTqS$47.rLwIyM18yOsW$47.sDxO19yOxIpF$47.qXyD7yOyEvUxU2yOyKvGvKyN4yOtL$47.MxH6yOpR2.KuDtWpC2.sCxJ3yOxGW$47.OxDyOwIuR2yOwV9.qIxK4yOqW$47.pOyHyOvKpVuBxBtQ9.qRyF4yOrT$47.pFyFyOxB2.rDrMC8.NxB3yOyEqS$48.wPyOxC2.CM10.rJxQ2yOxMpO$48.vQyOtR15.sFxR2yOqE$48.wByOuL15.pWvF2yOtB$48.xDyOxDP14.qVwG2yOwBpB$48.wO2yOvL12.TrKwD3yOvTqG$49.wP2yOuI9.pNsLtCvW3yOxJtDpV$50.2yOsK3.G5.PILsPyJ2yOtCrLX$49.pO2yOU3.wWuE8.vL2yOtFqVM$49.rOyNyFpN13.tNyNyOwKqOK$49.pCxQyOtVD9.sLsBtFwP3yOuXpI$50.qN3yOrD7.8yOxXrUB$51.SwO2yOxHsWT3.uH8yOyAqOE$51.FvU4yOxXwTsNqJtD8yOwBLB$51.tK2yOxOxK4yOqI2.FrUxA4yOtKQ$50.qMuQwOtNXQtJxMxQvEpJ4.rHyL3yOsDU$50.pAsRvPuAQ2.rLtVsJpMDNuC6yOuIpA$51.pAtLxWuQT.RqBpTpNrK9yOrQC$10.UD2.G36.pUtExTyOxGrAqIpSOEpW9yOwKqN$7.qBvGwTwPvItUtGtHtArRpF32.KtEwO2yOwQsIrDpL3.N9yOrO$6.pExS4yOyIxTxNxHwLuJqV31.tLyIxLuHrIqDqKqJV7.qNyD3yOyLqG$6.xV10yOxXvJqU29.JvSuOpL4.OM7.pTxQ3yOwEpI$2.CIEqQ12yOyEvBqDG27.LuCuNpL12.pIuR4yOvEpU$.CpSqQqWvO13yOxKtKrEH26.IsWwLvHpI8.sI8yOwDqN$.pKsRuTvW14yOxEvHtLqI26.JtBvS2yOvI7.tQ8yOwQqC$ErQwK15yOuWuUvGuSrXF24.XrQuLyD2yOwDN7.qUuGtKtAwA3yOvLP$TtW16yOqKrDtBuPtEqB24.rJuUuVsKpL14.sV3yOtIA$pIvK11yOsCrKvUyOsUAHqBtCtQrUpQ22.MsPtVpT15.qBwS3yOrVA$pMvU9yOxDqP.VwDyB3.EqPtAsWrOpV21.pNtEuUqS14.rWwG3yOxFsDT$pJvH8yOyKvJrLqDtGwU5.OqTsFsKrNpD18.FpGqOtGwQyOyAB8.UqOsGuGwT4yOxOtNpT$pGuI9yOxHvTvQwNqV6.NpUrNsLqM17.GqHrKsJtSvT3yOxB7.pItTwDxCxX5yOtXpP$pGtP9yOyLyBwTpV8.CpVsPrMQ16.RqPsCtHtUtXvC2yOxTtX7.rJuFuJuGwH3yOxQsMN$pFtG9yOxAsK11.S2sFqDRC2.WpE9.GpWrNsLsBqBN12.QqOqIqBsLyC2yOuUqA$pAsRxV5yOyBwGsO13.GrLsPrMqRqGpKpCrPpM6.OpIpWqRrVsUsWrJS13.pOrLrKrSvG2yOxMrG$NrQwO4yOyFwNtKW13.CqLsLsNsGsBrLsDtGR4.EpApUqUsAtAtMtNtCsCqHF6.tJwHuErJqVrKuCxByD4yOtDP$BqBuJ4yOyHwStVpX14.pHrIsKsUtItEvQtMpLpNpTpUpXqDqLqVrLsDsQsSsKrWrSsLyOxCQ3.FsS2vTuPuFvCxF5yOvJrGK$.MrIwG3yOyNxQvMsGU13.HpNqUsKuAwIxKsVrFrDrFrKrRrWrTrMrIrHqUpXpJpDpFpR3yOyErJ2.JqJrLsMtVvNxL4yOyCvMsLpQC$2.WsDwX3yOyAwHtNqK14.GpJrUuAyOxNsWsIsArWsBsArRrDqRqPqMpRO5.uVyJyLwPqL3.RqLsDtXvWxRyL3yOwVtRqGD$2.BpLsQwU2yOyBwHtSqWD14.WrKvPxOtRrTrHrErFrBqHpJVWpGpLpAG7.rItWrO3.SqXtGuSvIvOwBxI2yOwPsVpI$3.KqJtOwTyNyGwSuKrSpG14.WrUvDtCpWpIpE2pHpBK3.DHGC8.XrPqJpHqQsWvKxOyJxNwJwIxSyOxWuIqFB$3.BpCrLuNxAyBxOwCuDsDqGL12.pRsOrNJC.ABA17.rAvHxAwMwBwRyB6yOxXuIqFC$4.HpSsFvCxJyMyKxOwFuNsSrCpTS8.pQrPqO17.HyAyOuXqGpJqWtQwQyByAxOxQyB5yOxJuAqHD$4.ARqIsRvIxN2yOyHxKwAuJsTrJpWF4.AqWsCqUK18.uX3yOuVtItUuUwIwVwWwFwDxI3yOxQuXrTpHB$5.FpGrCtJvRxR2yOyKxOwFuNsTrBpNNHpCrDtCtMsBpR20.sPxRyNwHtVsGsEtFuIuUuNuPvRxDyBxXwKuCrQpOF$6.NpXsAuGwHxU2yOyCwSvFtRsPsDsCsSuBvDvCtOrNpQI20.pCtVuUtSsHsLtTvLwLwKwHwRxIxLwSvFtKrLpLC$6.BXqPsSuUwNxQyEyAxKwSwFvTvNvSwEwKwCuUtDrPqPpXpMU13.pJK4.rAtVuGuEvGxHyK3yOyFxOwRvKuAsLqOQ$7.EpFqWsWuUwKxNyIyOyNyIyCxUxPxGwRvUuQtKsMrWrNrEqLT11.qMvWwRuArXrUsXvBwTxOxTyD3yOxEwKwCvSuXtVsOqXpD$8.FpFqRsKuDvRxDyG3yOyLyDxMwTwCvIuOtXtJsRsBrFpN4.OXB4.pJvW2yOxHwNwTxRyL3yOxWwPvJuPuIuGuAtJsIqWpHB$9.GpBqFrOtBuQwGxP3yOyKyAxLxAwLwAvMuQtMsKrMqJSDMpBpR2qGpC3.HsVwUyMyNyGyEyGxWxUxPxCwHvMvBuTuNuGtRsRrGpPG$10.IpDqFrMtDuXwOxW3yOyNyHxXxMxDwPvQuDsRsA2rUrLqTqJqKqSrHrTrSqWpWpVqWtMxAyFyKyJxQxIxHxCwMvSvDuSuNuHtVtCrRqBN$10.BPpOqTsHuBvQwWyD4yOyMyFxTxIwKuFsVsXtJuCuJtMrXrAqVrPtMvSwNvRuKsRsWvCxNyGxVxJxK2xPxBwEvJuTuGtPsRrKpWO$11.FXpXrGsTuIvPwSxW4yOyMyDxSxDvJuEuLuXvRwFvSuBrGpOqMtWxL2yMyDxQxExNyEyBxNxIxNxPxFwHvFuFtLsQrRqMpHJ$12.IpBqArIsSuAvDwHxLyI2yOyIyGyCxXxSxGwRwMwRxAxBwHtUrFrJuAxS7yOxXxEwQwGvJtXsLrHqOqHpWpGOD$13.HXpWrFsLtQuUwCxFyAyExWxVyLyMyOyNyHxQ2xGxNxSxOwPvIvNwUyM3yOyBwMvKuXuQuEtHrWqQpTpGpBXSJC$14.HpAqArHsOtTuXwFxHyA2yC5yOyJxBwHxGyJ3yOyAwUxCyGyOyAvXuCtCsTsQsErIqKpRpIpDpATNE$14.CMpHqLrSsXuBvDwIxMyFyK6yOwSvKwDyC4yOxTxBxFxJwNuWtMsSsKsCrMqSqBpNpGXSLE$15.FTpRqWsDtDuAvAwFxKyDyGyIyN3yOxTwNwPxMxXxQxHxGxEwUwKvSuStRsWsJrWrKqRpXpJWQJD$15.BJpBqBrEsFsXtOuLvQwSxGxCwWxBxLyByGxWxJxDwVwJvOuSuDtOtBsNsCrRrJqVqHpQpBOGC$16.BKpDqDrDrVsHsStNuRvOvRvOvLvKvJvRwHwLwEvSvFuKtCrMqDpIpDpEpFpCRIC$17.AIXpUqNrBrGrOsHtHuAuGuEtStAsKsPtJtVtWtNsSrLpWSG3C$19.DOpEpPpVpWqDqSrPsHsLsFrNqRqFqGqQrAqWqJpNTHCA$21.DJP2RVpHpWqJqMqGpRpDR2NMJECA$24.3BCGNSUPJC!"
  },
  {
    "id": "kronium",
    "code": "K4s",
    "name": "Kronium solidus",
    "R": 18,
    "T": 10,
    "m": 0.24,
    "s": 0.029,
    "kn": 1,
    "gn": 1,
    "rings": [
      1,
      0.3333333333333333
    ],
    "cells": "9.GL2OGB$6.BpPrIsM2tDsPrVqTpPO$5.pKsRvRyD4yOxHvRtVrVpUE$4.qEuS10yOwFtLqRJ$3.OuF6yOyL5yOxHuCqTE$3.sFyG3yOxEuCtDtTvJxHyL3yOxHtQpX$2.pPwX3yOsC3.BqHtBvWyG3yOwIsFO$2.uP3yO7.pIsMvRyG2yOyLuFpS$.qMyI2yO9.pPtBwN3yOvWrA$.vGyOwN4.qJsHrQqEB2.qTuNyB2yOxCrSB$pPxMyOpN3.yLwSqMpUrIrA2.TsUxC2yOxRsFG$sHyGvEJ2.xWxC3.GrXL2.rQwL2yOxRsCE$sUxEtVJ.tVuXpN4.sPO2.qWwN2yOxErN$rIvRuFpFrIqRsHpU3.pDtT3.rAxP2yOvWqM$pItTuUwFqMrAsFrQpD2.yBqE3.tG3yOuApF$.tVyGwFvMtBrVrXsHtQyOsK3.ByG2yOxUrQB$.sWtVyLyOvBqTpFvJwDpD4.yB3yOuCpF$2.tBxCyOvJpDqWqM5.4yOwAqE$2.qTuUwVuAsRTB.BLsW4yOwLqM$3.rGsHvWuAsUsCsPuI4yOxHuNpX$4.2sCuIvMwSyLyOyLxWvWtJqOB$6.qJsKuKuStTsHpP$7.B!"
  },
  {
    "id": "asterium",
    "code": "3R5s",
    "name": "Asterium solidus",
    "R": 27,
    "T": 10,
    "m": 0.27,
    "s": 0.037,
    "kn": 1,
    "gn": 1,
    "rings": [
      1,
      0.5,
      1
    ],
    "cells": "23.BQpAVOE$20.BJpKrDsRtJtBsFqTpKG$6.OpFpKpALB2.BLpDpUqJqWrGsFuIxC3yOxUvRtGqTQ$4.pIrQtJuAtOsKrDqHqCqRsCtVvMwQxCxExH8yOyGuPrIT$2.ErDuXxU2yOyBwNvGuXvWyG17yOuSqWJ$2.rQwS28yOtLpN$.qEwL29yOwAqRB$.tO2xWyG27yOyDrNE$.uSvEvOxH19yOxUxExW6yOsHJ$.qTrAsWxC4yOwLvWxE11yOxJuNuIwN6yOtGT$3.rIxW3yOtLpXrIvT4yOxPwIwAwNxHxPwXsUqErQwA6yOvBqC$3.rNyL2yOuI2.TxU3yOwLrLpFpKqWsWuIrX2.qTwS6yOyGsFJ$3.sW3yO3.rV4yOL5.pS3.rVxP7yOvGpP$3.uK2yOtO3.4yOtO10.tDxE8yOrS$3.vR2yOqC2.tO4yO7.pPqEG.sCvBxR7yOuIQ$3.wQ2yOqM2.4yOwL5.TtTwSuCT2.qWuXyD6yOxEqC$2.BxH2yOqW.vTyG3yOqH4.rN3yOxRT3.qWwF7yOrQB$2.pNxM2yOqE.uCwDxHxUuU3.pFuS5yOL4.uAyL6yOtLpA$2.qExP2yOOJpSrStBtO3.qWxC6yOG4.sPyL6yOvOqOL$2.qMxR2yO8.qCxW7yOB4.tQ7yOyDsWqHL$2.qOxUyOxJ8.vM7yOwXB4.9yOwDtDqJE$2.rAyDyOwIB6.qJ8yOuUB3.wI3yOyLxU5yOwNtBpI$2.rVyLyOwSQ3.VpIpD9yOtGE2.rI4yOvEuSxP5yOvWrA$2.tO2yOyIqMOpKsRvBuUxJyOyBxCxJyI4yOrL2.qM4yOwXpFqRwD6yOsPE$2.wL3yOtTsPwL4yOyDtOrXtGvTyD2yOwNB2.yL4yO3.vT6yOtQJ$.qT4yOyB5yOyLqM3.sHwV2yOpS2.ExU3yOtT3.yD6yOuCJ$.wN9yOxWpN4.pAwIyOvT3.rVvWyDyOyL3.rI4yOyL2yOtLE$qHyL8yOwVpX6.xUyOqHB2.BsRvOwV4.4yOxMxJyIyOrX$vOyB7yOwXpX6.pI2yOtQpF3.GrStJ2.pD4yOwFuAvJxPwDpN$tTwQyL6yOuC7.uF2yOxRqW6.OsM3yOyLuU2qEtDwLsF$qHtTwXyL5yOtTqHE5.wL3yOrX5.pIxE3yOxWtD3.qWrS$.pKtLwVyL5yOwVtBpN4.xH3yOsC4.qO4yOwVrG$2.OsUwAxP3yDyG2yOvWrXV.rSxW3yOsKVJpIuA3yOyDvEpF$4.rDtLuFtVtOuCvOxMyOyGuSqWxC4yOuPtDuN3yOyLwNsU$10.pXtDwLyL12yOxRuFqE$12.sRwX11yOwLrQ$12.TuNyD9yOvWpN$13.rVwV8yOxJpA$13.VuCxHyL6yOrA$14.pPtGvTxHyByI2yLvB$16.qEsKuFvO2wI$18.QqWsKB!"
  },
  {
    "id": "pentabullium",
    "code": "3B5s",
    "name": "Pentabullium saliens",
    "R": 27,
    "T": 10,
    "m": 0.31,
    "s": 0.038,
    "kn": 1,
    "gn": 1,
    "rings": [
      1,
      0.75,
      0.3333333333333333
    ],
    "cells": "10.CpEqRsCtAtGsXsDqWpJC$7.IqFsWwA9yOwTtEpT$5.pBsMxB15yOuUV$3.ArSyF19yOpM$2.AsW22yO$2.rV23yOxP$.pIyJ9yOyKyCxRxIxLyH9yO$.sG8yOwVuIsMrUrHpWRpXuR9yO$BuT7yOvOU8.sN8yO$LwH6yOwE3.CrMuIrL4.vS7yOsN$W6yOyCF2.BtW3yOtQ3.A8yO$pS6yOuA3.rM5yOqODKpL8yO$rE5yOyNpC2.W5yOyHyIqLrQuO8yOrA$tQ5yOyC2.CtW2yOxHqX2.qUrCvM10yO$wK5yOyLrJEsD2yOtC6.wU4yOyL5yO$8yOxH2yOtJ7.vG4yOyE4yOyI$10yOyN8.sA4yOxO4yOxB$wE10yO8.sV3yOxLwJ4yOtF$M10yO7.N4yOuIuD3yOyE$.6yOyL3yOuC4.CqW4yOxRLsV3yOuF$.6yOtU5yOxXxE7yOuJ.vI2yOyM$2.5yO.wQ13yOqEA3yOuP$3.4yOIsC12yOyGXuE3yO$3.vJ4yOsD13yOwB3yOuJ$4.11yOyFxRxHxKyM5yOxX$5.8yOyNuPqXpLqNvF5yOyNqM$5.rH8yOsMDCrE5yOyNtD$6.sA15yOxSsH$7.pPxC11yOxEtE$9.qDtMvJwPxJxPxOwXvGrW!"
  },
  {
    "id": "hexadentium",
    "code": "2D6s",
    "name": "Hexadentium scintillans",
    "R": 18,
    "T": 10,
    "m": 0.18,
    "s": 0.018,
    "kn": 1,
    "gn": 1,
    "rings": [
      1,
      0.75
    ],
    "cells": "15.pUsKrI$12.qExP3yOyGvEqO$11.pSuStT2.LrV2tB$11.qWtTqJ3.pDuCvRpD$11.pXtQtB4.uKyOuK3.LqErAqH$11.JrSyOxRsWVBtO2yOxWsUpArGtDuFvJvBpK$6.pI3.qEsHwX2yOxRtVqRpDrL5yOxUvOwQ2yOqE$4.qTtJtOuCvRxHyDxJvRwV2yOvBqH3.pSwS7yOyG$3.tOvBxJuPsHqEpKqJtBuXwL2yOtJ4.GsMyI6yOyLrV$2.wQwVxWyOqT4.JrIuCuU6.JsRxP6yOxUvW$.pK4yOuX6.J7.pDuA7yOxRuN$.uS4yOwVqT13.pIuU2yOxMvGuPyGyOyGuIT$.xH4yOyLvRsUqJ12.pP2vJsKqE2.qWwItDG$.wX6yOxJvB14.V4.qCvGrI$EuUwQyD5yOyI19.rGvRpA$.sCuPxM5yOwD18.BuXwN$.pArDwN2yOwQuFsHpS17.LsPyOqH$3.J2yOtBpPE16.VsCuU2yO$4.xEyOqC18.uAwQwDyIvMpAVE$4.tQyOJ18.2yOyGyOwLsUsFqTB$4.tTyO19.yG3yOxWsWsRtDpA$3.EwNyOrA18.uAwVxCvMpA.qMvOpD$2.EsUyIxJpKqHsPuItL14.pPrVqW4.yO$2.rVuAtBB.rVwQ2yOvG19.pIyO$2.uIsRqC2.rSyG2yOyGqM5.TsCpS5.pF.BLpKyOvR$2.vJwLL2.sC2yOxRwIqT4.sK2yOuAqCB2.3yOuFtGyOxR$3.yOG2.pN2yOyDwFqC4.uK2yOxWtVrQsC2yOxEuXuUvEuX$3.vOyO2.rIuKwNyOyBqJ3.GuFyL6yOrV2.LpNpA$4.uIxEtQtGsFpDqMyOtL3.OuKyI5yOrV$5.pUsHrLpN2.sMwQrVB.qTwN5yOwLE$7.B4.sWuUtGsR5yOvOvGtDV$13.sPvG5yOvWuNuUsUT$13.qCtLvTxJyL3yOxEvGqW$14.pDsKvExP3yOvOpX$17.rXtQrS!"
  },
  {
    "id": "bifolium",
    "code": "3F2l",
    "name": "Bifolium lithos",
    "R": 27,
    "T": 10,
    "m": 0.24,
    "s": 0.033,
    "kn": 1,
    "gn": 1,
    "rings": [
      0.75,
      1,
      0.25
    ],
    "cells": "12.yG7yO$8.rN13yOuU$7.17yO$6.19yOQ$5.21yOwI$4.10yO5.rD7yO$3.8yOV9.7yO$3.7yOrD11.7yO$2.8yO13.7yO$2.8yO13.7yO$.9yO6.sUqJ5.pF6yO$.9yO14.7yO$.8yO15.7yO$yL8yO14.yG7yO$9yO14.8yO$9yO14.8yO$8yO14.9yO$8yO14.9yO$8yO14.8yO$7yOwF14.8yO$7yO14.9yO$7yO14.9yO$7yO6.tBV6.8yO$.6yO14.8yO$.7yO13.7yOyI$.V7yO11.8yO$2.8yO9.8yOsK$3.8yO6.10yO$4.22yO$5.20yO$7.17yO$8.14yO$10.9yO!"
  },
  {
    "id": "dilapillium",
    "code": "2L2r",
    "name": "Dilapillium rotans",
    "R": 18,
    "T": 10,
    "m": 0.36,
    "s": 0.06,
    "kn": 1,
    "gn": 1,
    "rings": [
      1,
      0.3333333333333333
    ],
    "cells": "6.xW2yLyIxUwIsM$4.vT8yOwXqH$3.12yOuK$2.wX13yOwQ$.pK6yOvWrXrS6yOuA$.5yOyGtOG4.5yOpN$.5yOxPvOuPsK3.pU5yOJ$pN10yOuA.V5yOqM$qO11yOvMrGxH4yOtT$qE12yOxH5yOxM$Q5yOwNuS12yO$.vE4yOsULO5yOyL5yO$.pX4yOvE3.sCvWwQxEyI4yOwL$2.wF4yOpI3.pFuCxM5yOpI$3.6yOqWrGwDyL6yO$4.14yOpD$5.yB11yOtG$6.tByI8yOpS$7.BuCxEyG3yLuK!"
  },
  {
    "id": "pentaquadrium",
    "code": "4Q5s",
    "name": "Pentaquadrium solidus",
    "R": 36,
    "T": 10,
    "m": 0.16,
    "s": 0.01,
    "kn": 1,
    "gn": 1,
    "rings": [
      1,
      0.6666666666666666,
      0.3333333333333333,
      0.6666666666666666
    ],
    "cells": "22.GpKqCpKJ$20.JrXuFuUuKtDqWpA$19.pXwQxHxCxJxHvWtTrQpUO$18.pPyOxHvOwXyLyOyLwIuPtBrQqHpDG$18.yOvTrQtGwN4yOyDwQvGtTsKrDpUO$17.yOuP2.sCxE7yOxWwQvBtDqTO$16.yOwD3.tD6yOyL4yOwXtOqHE$15.2yO4.yL4yOwXvTwDxJ4yOwNsRpN$14.wLyO4.uX4yOvEqWqMrSuUxW4yOvMsHpP$13.pIyL4.qO4yOxU3.GsMwV4yOxHuPsMqEG$12.pDyL5.2yOyL2yO5.qWvOyG3yOwLuSuAtBrGpIE$12.yO5.5yOsK5.pXuNwXxJwXvJ2tDtVuPuAsRrGpUL$11.yO5.6yO6.qJtQtVsWrGpDpIrGtVwDwSwAuStBqWQ$10.yO5.5yOyL5.BqTuFsKT4.pUvE3yOyBvWtGqME$9.yOpK4.yI4yOvW5.sCvTyOyBV5.pSwV5yOvErXpD$8.pSyO5.4yOsK5.uAyGyLyOwDO5.qTwX5yOwVtDqEB$8.yO5.4yOpN6.2yOxCyOuK6.qOwLyL5yOuPrIT$7.yO5.4yOqJ6.yD4yO7.qOvBwNxExRyG2yOwSsUqCB$6.yLE4.uS3yOwA6.tQ4yO7.BrDrQrNrSsCuSxM2yOvBrNpF$5.qWvT5.4yO6.pP3yOyI6.qEsRvJrV5.vEyIyOxRtTrDpIB$5.yO5.yI3yOpI5.rGyOyI2yO6.rIxJ2yOrI5.tJyG2yOwVuFsCpS$4.yOpU4.4yOsR4.EvWyDuUvOyOqO6.yOyGxMyOqR5.tT4yOyGvJrXO$3.yOxP3.O4yOxE5.yOxRqJqCuNyO6.yDyOvRyDxHpF4.GyB5yOyBtTV$2.wLyO3.qC5yO5.yDyO2.VxCsM5.tL4yOuF5.8yOuUQ$2.yO3.pU2yOyL2yO5.pUyOqW2.uKyLJ5.4yOuP4.pX5yOxPwNxCyOuUB$.yOpS2.B5yOpU5.xJyOpPQvWyOqC4.rL4yOrD4.pK5yOwAsFqWuPyOtJ$tQwDqHJQ5yOwF5.tGyOvErSyByL4.QvOxRwAxWyOrX5.2yOxM2yOxMG2.vByOpD$uNuKtDsP6yO5.pI2yOtT2yO5.yOwAqTsFxWyO5.tB5yO4.yOwQ$qTuIwF6yO6.yOyGrXyDyOpS4.yIyO2.rNyOE5.xH4yO4.vEyO$pItO2wFwIxE2yO6.2yOGsMyOxH4.qJyOJ2.wAvW5.rL4yOpU3.pFyO$.rNrQrLsHvOyOwN5.xUyOE.wQyOO4.yIwSG.tByOpX5.xW3yOtV4.yO$4.pSuNyIqT4.sUyDuNqRxWyOsU4.yByOsPpXvJyOtO5.4yOyL4.yOrL$4.LtOsUrVO3.uXyDtLyBxEsW3.B2yOwFtJ2yOsU4.L5yO4.uSyO$6.qJsFrLqEpIuAyLsRtGsHpS4.2yOvGsC2yOrX4.B5yO5.yO$7.qOrSsHvRyOxCpN6.tLyOtV.yGyOqE5.vO4yO5.yO$8.OqJvWxMtTO6.xEyO.sPyOtV5.J4yO5.wXqH$9.qJrXrNrVpU5.qEwXsRsC2yO6.4yO5.pXyO$11.JpXrG5.qHvTwS2yO6.4yO6.yO$13.qWqE4.qJsUyGxP6.4yOpI5.yO$13.QqRqWqJpSqWrSxJuX6.4yOuN5.yO$15.pDqEsPvWyOvT6.xR4yO5.yO$17.rIwAyLrQ5.uU2yOyByOsH4.yOqE$16.GqOtLuKrV5.2yOyD2yOB3.uXvB$17.GqCpNsHpX3.5yOrI3.vGwF$20.rGsK2rN5yOxJ3.tTyO$20.JqWtB3yI3yO3.pKyO$22.tTuAuNwAyGyOtJ3.yO$22.VpAqJtVxMyOrN2OyO$24.OsUwQvEtLsWyO$24.BsKtLsWtGxHtV$25.rNqMqCtLqR$25.B!"
  },
  {
    "id": "urium",
    "code": "3U4b",
    "name": "Urium brevis",
    "R": 13,
    "T": 10,
    "m": 0.323,
    "s": 0.0429,
    "kn": 1,
    "gn": 1,
    "rings": [
      0.75,
      1,
      1
    ],
    "cells": "14.FMQ3RPKD$11.CSpPqLqXrGrJrKrIqXqJpPUF$9.BXqKrXtGuEuR2uWuRuJtSsVrSqMpINA$8.KqLsRuQwHxJxWyAxXxVxRxGwGuQsUrGqApCI$7.TrTuUxG9yOxVvStRsBqTpSUE$6.RsOwQ13yOxEvSuOtIrXqNpHJ$5.BsMxS16yOxQwIuWtIrSqLpJM$5.rKxS6yO2yLyM8yOyAwLuXtMsFqXpVpAKC$4.pJwK5yOyMxUxKxExIxVyJ7yOxGvNuFtBrVqMpHMEB$4.tF6yOxAvEuPuUvKwLxQyK9yOxFvXuRsSqHREA$3.pBxM5yOxGtKrWrQsEtLvAwPxRyI6yOwSvIuTuOuRvFuUsIpSJ$3.sJyI5yOtCpNTpDpRrAtCuUwAwUxO2yBxUxFvWuVuIuOvCvHvMvWvQtRqWVD$3.wLyM4yOvI5.QqVsPtMuIvJwCwGwFwHwKwIwAwKxG2xSxQxIwGuGrPpQWNC$2.qPwU5yOpV6.pAqLrHsGtJuAtRtDsSqWpFWqTuGxK2yOxVxHwAtUrNqKqIqCpCA$2.uIwV4yOxD8.BVpQqIpX8.qBvN2yOxOwTvOtLrOrFrSrPqJM$2.tSwV4yOX21.AqQvJ2yOyLxTwPuSsSsEsOsMrKpE$.pQtMxAyN3yO19.pFuOwXxJwIwHyE3yOyCxCwIuKtGtFtDsGpND$.pBtOxByJ2yOsD20.LvU8yOwQwCwVvNuBtTtUsSpNLMI$.pJtVwTyA2yOqG22.tV7yOyMuRuFwIvUuOuNuSsSpUpMpPpAD$.pXuAwExQyOvXpVJ22.vJ2yLxIxFyM2yOwKsAsDwJwBvEvOvQsOrArDqSpLKD$.qFtHvHxUyOuAqIpBA8.pDC6.AvCwPuMtXwTyOyFwDsUrRvByAxSsTpQsUxRwIwFxIwEtFsRsLrKpVpDM$.pSrWvA2yOuCrVqB8.rIrNR7.rJ7yOuU2.VvAtLpTpXxEyFxByJyOwDuLuBtJsBqTpVM$.QrRwOyOyKvBtIqL7.sNwEtRqMS8.wI2yOyJxS2yOrH3.rPqDpDuTyOyI3yOwLvPvJuMsXrPpTF$.EtFyB2yOwDtNpE3.BGHrHyOxJvAsOqRS7.tS2yOvHrCtExIuS4.pVpFsUyL5yO2xHwWvJtOrKpE$.pAuWyN2yOwRrF4.HQpLxWyOxIvEtErRpE2.vQ3yOxGxV2yOxH3.pE4.TpRrWxV8yOxQvNtEqLL$.qMwG3yOvJC4.FSrU2yOxSvUuDtJqI2.pM8yOqC8.qLrQwXyL8yOxHuSrXpJ$.sBxB3yOrN6.qT3yOyCxQwDvFtCpM4.uQyOxPuPvVyOyI8.pUrWvSyByN8yOwGtKqNI$.tGxG3yOpC5.DxS3yOxHyExPwIvLvArR4.vOtP3.wM8.JrEuExAyAyL7yOxOuTrSV$OtRxJ2yOvKH5.qSyF5yOyArDqF3yOvMpQrN2yNuD12.qAsIvFwTxRyCyIyN5yOwCsVpM$WtUxK2yOsXB5.vExP5yOyL4.wXxJwAtRyD2yOqF11.PqLtAvAwGwQxCxUyL4yOxGtVqBA$pJuAxI2yOrU5.rXuTxHyL5yOrU5.O2.C2yOpN11.QqSsUuEuQvFwLxRyK3yOyGuQqLB$pXuAxAyMyOrDB3.pSsJvAxGyM6yOqV8.pByOsXW11.SqOrUsKtEuSwNxTyM3yOvHqUD$qFtPwHyKvIrAI3.pPsLuTwXyM3yOxWX.yJvK3.pQrK3.SqVqRpTNE2DB6.GpIqErFtBvHxFyL3yOvRrAC$qCtCvOyIvErNpGA2.GrOtXwLyK3yOvM8.xOyOE2.pGsAsOrJpQpMqEpB8.GpNrOuFwXyN3yOvWqWA$pTsNvBxSvFsIqHI3.rFtOwHyH3yOyC9.2yOvFsHsSuNvCuSsVsPtApD10.qJtQxG4yOvVqN$pLsHvAwDuPsRrDUDEpWsNuAxJyOyNyI2yOvO9.pV2yOxUwRwJwHwCvSsW11.pMuGyG4yOvHpS$pEsEtTuRtTsPrVpRVpOrPsStO3yOuX.uJvLqV9.2yOyMyHyGyEyOwRU11.pUwJ5yOuCR$SrPtAtJsPrXsHrEqJrDrIqWqXyM2yOvO3.G4.wM2yOuOyI2yOyL4yOtP12.tD6yOsB$FqVsGrRqWqRrVsLsB2sFrEqAvX3yO9.xW5yOxU4yOqQ11.pB6yOwEpN$.qCrHqJpMpPqVsEsWsSsLsHuGvGxW3yO9.uO8yOvRpE11.xV6yOsM$.pFqFpMTWpWqRsEsPsMtDyOyCqGTvMyOrW3.pHqI3.wT7yOxBpG10.AwT6yOvHQ$.DpBLAFpEpIqJrQ2sLyGyOsFpPpFqJpK3.sNxP8yO2yLyBqL2.B4.CB.HuC6yOxQqD$6.KFKpQrWsOuHxWwKsIrPqUpCA4.yK5yOyJxKxFxGwP2.A4.RpHpApIsU6yOxWrR$10.pSrSsDsTtSrBrTsDqLpPqEpL3.yM3yOyCxBwBvPvIpL6.WrFrCrEtS5yOyFxHsV$9.pL.pCqQ2rHqVrJsR2sEuHyOyDqErEvIvVuAtUvOvRuMsUpJ6.HtFuEtNuU2yOyLyNyHxIwCtN$9.qE2.CpSrGrQrIsHsUsQtH5yOuVqTrJtPtSrNpH7.sV2xCxD2yOxPxRxNwFuKtI$14.UqIqFqIrPsOsIsMtR3yOuH3rCpI7.ArQyD4yOxDvWvXuUsSqU$16.HGSqUsOsBrOrQrLrBqMpUpEH7.CsJ5yOxBuHtRtArAO$19.FqBrVsNsOsArMrDqQpWN6.FsG5yOwTtErPqXpE$20.rNuTuAtLsOsWsLrUqTpKNGJSUpKsN4yOyLwMsMpRT$19.MQpAqIpPqRrWsIrVrFqTqHqAqEqTsAuS4yOxVvSrV$20.JpFpOpRqGrErUrV2rRrUsDsMtNvRyOyMyJyBwVuNqV$22.FpFpUqKrDrOrRrVsHtIuLvXyKxSxFwSvOtGpI$20.GpMpH3.QpPqOrFsDtUwGxJwRvSuXtRrK$20.ApBpX4.WqCrBsFuLvXvEuAsXrQpJ$27.pGqSrRsKtVtHsGqUpN$22.G4.qPrWrRrErJqSpJ$26.V2pHpCWN!"
  },
  {
    "id": "tetravolvium",
    "code": "V4",
    "name": "Tetravolvium",
    "R": 18,
    "T": 10,
    "m": 0.24,
    "s": 0.0279,
    "kn": 1,
    "gn": 1,
    "rings": [
      1,
      0.3333333333333333
    ],
    "cells": "13.rSvBxR2yOyBuNrLG$11.BsFwAyL5yOyD2tLqJG2.T$5.BpFpIJ2.rXwNyOtGpI2.qJuXxRxHuUwAtLrApXqCqE$4.TrLsFrApA.sRxEwIrS6.qCsMuAuIxMvOtDsFsH$3.pItDuSuKsFqCvGyLyIpU8.EVqHsMyOwXuXuFuN$2.pDtLwIwXwDtGxU2yOJ4.sMwNyLsPE3.ErQyOxUwNwFpN$.GsPwNyByOxUxW2yOpD4.pUvT3yOrD5.uSyOyGxUvB$.qTvRxW5yOwS5.rLyGwVtQxRuS5.pUyI2yOyL$BtTxMyG5yO6.rX2yOvEwDuF4.pAqJvM3yOpK$pFwIyLxWyL3yOyI6.pN2yOxWuKqT2.pUqWrQsRvExW2yOqW$qMyLyOxJxPxHxCwSwF8.OpFJ3.tBuAuKvBwIxE2yOrG$rD2yOxCwIvBuKuAtD3.JpDO8.wFwSwXxHxPxJyOyLqM$qT2yOxUvEsRrSrApU2.qTuKxU2yOpN6.yI3yOyLxWyIwIpF$pI3yOvJqJpA4.uIwAvG2yOrX6.5yOyDxJtTB$.yI2yOyDpU5.uUxPtQwXyGrL5.xC5yOxUvRqT$.vBxRyGyOuP5.rG3yOvTpU4.pD2yOxWxUyOxWwNsPG$.pKwDwNxRyOrNE3.EsRyLwNsM4.J2yOxUtGwFwXwItLpD$2.uKuFuXwXyOsKqHTE8.pSyIyOvJqEsFuKuStDpI$3.sHsCtDvOxHuFtVsKqC6.rQwIwXsUBpArAsHrNT$3.qEqCpXrAtLvWuUxExMuUqH2.pItGyOwNsC2.JpIpFB$4.Q2.JqMtOtLyD5yOyLwAsFB$10.LrNuPyD2yOxPvBrS!"
  },
  {
    "id": "circium",
    "code": "C0v",
    "name": "Circium ventilans",
    "R": 13,
    "T": 10,
    "m": 0.38,
    "s": 0.07,
    "kn": 1,
    "gn": 1,
    "rings": [
      1
    ],
    "cells": "7.LQ$4.pItDyG3yIuKqR$3.rVyI6yOyLtQ$2.rVyL9yOuF$.pIyI10yOyLrV$.tD5yOvRvExH4yOyG$.yG4yOtDqMqErXwN3yOyLpU$LyI3yOvRqMLEpPtQ4yOrD$QyI3yOvEqEE.pItJ4yOrG$.yI3yOxHrXpPpIrAvO3yOyLqE$.uK4yOwNtQtJvO4yOyGG$.qRyL11yOsW$2.tQ10yOyDL$3.uFyL7yOyDpN$4.rVyGyL2yOyLyGsWL$6.pUrDrGqEG!"
  },
  {
    "id": "amoebium",
    "code": "3Ad",
    "name": "Amoebium dentalis",
    "R": 27,
    "T": 10,
    "m": 0.28,
    "s": 0.031,
    "kn": 1,
    "gn": 1,
    "rings": [
      1,
      0.8333333333333334,
      0.3333333333333333
    ],
    "cells": "27.pX8.pXpE$25.xQ2yOyNuDI.rWxF5yOpQ$24.xS4yOwFrXsTxD8yOuA4.pBqP$23.wK5yOxWvEwByN10yOsFpTrNvOyIyOxR$22.pP7yOyM12yOxNtQtUxF3yOvS$22.14yOyJyH6yOxCwAxT4yO$21.tK3yOxW10yOyJyL13yO$15.2yOtN3.3yO2.uVyN4yOrFpMxU5yOuO10yOpR$13.rO4yOpG.qV2yOxT2.tUyE3yO3.uJ5yOrErP9yOuH$12.pC6yOVxE2yOvRC.xP2yOyL5.5yOR.B8yOyC$12.7yOxG3yOuIpNpK3yOyH5.4yOxO3.vL8yO$11.tJ3yOxV7yOrGqFvS4yO5.4yOpD4.wXyCxL2.E2yOqS$11.vV10yOpW.I4yOwF5.pE2yOqE5.yHyOyJ3.vX2yO$11.G9yOtC3.yF3yOpJ6.vA6.pV3yOqS2.tK2yOtEADqDK$12.rP7yOxG5.3yO14.5yOqPPuU8yO$13.uD5yOwE7.sA15.5yOuBpQxC9yO$13.qS4yOsG24.wI4yOqUA6yOsDrV2yO$9.A2.pG4yO4.H22.3yOrA2.yG5yOqTpHyByOtA$7.vF8yO4.3yOpH27.6yOvE2yOwL$6.xK8yOpU3.D4yO27.9yOuW$5.pC2yOuS.qH4yO4.B4yO28.8yO$5.uC2yO3.wT3yO5.4yO28.vS2yOtUqHqOpT$5.pV2yOqQ2.4yOrX4.vW2yO30.2yOxQ$6.10yO13.2yOvM6.uXxV6.2yOsO5.3yOB$6.pG9yO12.4yO6.2yOqF4.5yO4.qG6yOrX$7.9yO12.4yO6.2yOqH4.5yO5.vO6yOxI$7.8yOpU12.4yO5.xT2yO6.4yOqB5.yI6yOvX$6.uC2yOA.L2yO6.rJsT6.4yO5.3yO6.vX3yOF5.vWtOrMrTvG3yO$6.2yOI10.rV3yO5.3yOyL5.3yO8.yMxU4.rX3yOxPGsR3yOL$5.2yOyC11.yJ3yOtO5.2yO6.3yO13.vM10yO$2.OxP3yOsL3.yI2yO5.5yO5.2yO5.5yO12.10yO$D6yOwAJsA4yO6.4yO5.2yOuH4.5yO12.9yO$wQyM13yO5.xN2yO5.qV3yOrG3.wG5yOtN10.pP7yOwQ$vHxXyK9yOxI2yO13.5yOsE2.qQ10yOA6.wVyOyGrErM3yO$sVxFyB4yOyFwK6yO12.sC6yOtD6.X6yO6.rSrD3.qI2yO$qKwVxVyM3yOuP.sC4yOH12.7yOxLtB7.5yO6.tUrE4.2yO$pEwWxPyG3yOqG4.pKE13.pF6yOyKyCqU7.3yOyN5.sPyOxR4.2yOwO$pLxCwTxB3yOqC26.xW2yO16.4yO3.3yOvR$.xPvTuKxR3yO12.tHxNvFU10.tU3yOP13.pG5yOyN6yOuH$.qR.sOvK3yO11.wI3yOpK11.4yOF13.13yOsW$.sNqE.qHxV3yOrGrEyK2yOwP4.vG2yOsP12.5yO13.xQ12yOwH$.sVtIpFuGxP9yO20.6yOxJ12.rQ11yOuW$.qMuLvNwH10yO13.rGtE6.8yOxW13.4yOwLwXyAwIU$2.uEvOyJ3yOxP5yO13.pB3yOpP7.tIwF5yO12.uL2yOuW$2.rXvS3yO3.3yOrB13.sM4yO12.xSyOyM4.BK5.vX2yO$3.uU2yOB3.uQ2yO14.Q4yO14.L3.rL3yOuR2.pE2yOyG$3.qQ2yOrK4.yOrU15.qE2yO19.yJ9yOvB$4.xT2yOC2.2yOxNE6.yOsD28.sF9yOsS$4.qJ8yOwJ4.4yO14.yOtD13.9yOuO$5.wS8yOuN2.5yO13.4yO13.9yO$5.pNyH7yOvB.uC4yOrN13.5yO5.DqF6.8yOsW$6.yEyN5yOyFG2.sK2yOpH15.4yO3.I4yO5.qO7yOyJ$6.7yOK13.2yO8.2yOpI3.6yO4.tO7yOyL$5.sR6yOrH13.4yO13.vS6yO2.sE8yOuA$5.tE6yOqM2.A2qA8.4yO14.11yOxWvBtHtGsK$5.C12yOxU6.pI5yO14.9yOrH$6.qE13yOvD4.T4yOuN15.pM5yOyC$7.Q14yOxXtI.BFC5.TrRuW5yOwK5.vV4yO$9.vPxKwLuGtSwU9yOyEF5.12yOwEE2.tH3yOyN$14.xW10yOsH5.20yOwR$14.4yOyN7yO4.vC20yO$14.3yOtK2.7yO3.6yOuCsJ4yOwLyE5yOqF$14.qC2yOvE2.15yOqK3.3yOwXsCtOuPrE$15.8yOuQuP10yOI3.4yOtA$16.6yOyE2.uB10yOqU.5yOxG$18.tIxHxWwM3.O5yOyKyI9yOyJxL$25.pF5yOyBvFJ8.pWrP$26.5yOyL$27.4yOyD$29.uQsV!"
  },
];

export const LENIA_PRESET_IDS = LENIA_PRESETS.map((p) => p.id);

export const LENIA_PRESET_LABELS = {
  orbium: "Orbium (O)",
  orbiumLong: "Orbium long (O:2)",
  parorbium: "Parorbium (P)",
  gyrorbium: "Gyrorbium (H)",
  scutium: "Scutium (S)",
  gyropteron: "Gyropteron (G)",
  helicium: "Helicium",
  echinium: "Echinium (E)",
  hydrogeminium: "Hydrogeminium",
  gyrogeminium: "Gyrogeminium (V)",
  catenoctenium: "Catenoctenium (Ct)",
  kronium: "Kronium (K)",
  asterium: "Asterium (R)",
  pentabullium: "Pentabullium (B)",
  hexadentium: "Hexadentium (D)",
  bifolium: "Bifolium (F)",
  dilapillium: "Dilapillium (L)",
  pentaquadrium: "Pentaquadrium (Q)",
  urium: "Urium (U)",
  tetravolvium: "Tetravolvium",
  circium: "Circium (C)",
  amoebium: "Amoebium (A)",
};

export function getLeniaPreset(id) {
  return LENIA_PRESETS.find((p) => p.id === id) ?? LENIA_PRESETS[0];
}
