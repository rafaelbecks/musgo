SuperClean.default = ~clean;


(
Pdef(0,
    Pbind(*[
        type: \cln,
        snd: \fmx,
        dup: Pexprand(15, 20),
        dur: Pwhite((1 / 2.5) / 2, 2.5, inf),
        atk: 0.3,
        hld: 0.5,
        rel: 1.3,
        sustain: 2,
        amp: 0.6,
        harmonics: 0,
        degree: Prand([[0, 4], [4, 7], [5, 9], [7, 12]], inf) * -1,
        mtranspose: Prand([0, 2, 4], inf),
        mi1: Pexprand(0.00001, 18.0),
        tempo: 1,
        lpf: Pexprand(12000, 15000),
        cav: 0.5,
        pan: Pbrown(0.0, 1.0),
    ])
).stop;

Pdef(20,
    Pbind(*[
        type: \cln,
        snd: \blp,
        dur: Prand([1 / (2.5 / 2), 1 / 2.5], inf),
        atk: Pwhite(0.0, 0.3).trace,
        atl: 0,
        rel: 0.8,
        sustain: Pkey(\atk) + Pkey(\rel),
        nmh: Pwhite(1, 7),
        amp: 0.6,
        degree: Prand([[0, 4], [0, 6], 4, 5, -12], inf),
        pan: Pbrown(0.0, 1.0),
        cav: 0.25,
    ])
).stop;
)
