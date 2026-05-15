export const KuwaharaShader = {
    uniforms: {
        tDiffuse: { value: null },
        radius: { value: 2.0 }
    },

    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,

    fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D tDiffuse;
        uniform float radius;

        void main() {
            float n = (radius + 1.0) * (radius + 1.0);
            vec3 m[4];
            vec3 s[4];

            for (int k = 0; k < 4; k++) {
                m[k] = vec3(0.0);
                s[k] = vec3(0.0);
            }

            for (float j = -radius; j <= 0.0; j++) {
                for (float i = -radius; i <= 0.0; i++) {
                    vec3 c = texture2D(tDiffuse, vUv + vec2(i, j) / 512.0).rgb;
                    m[0] += c;
                    s[0] += c * c;
                }
            }

            for (float j = -radius; j <= 0.0; j++) {
                for (float i = 0.0; i <= radius; i++) {
                    vec3 c = texture2D(tDiffuse, vUv + vec2(i, j) / 512.0).rgb;
                    m[1] += c;
                    s[1] += c * c;
                }
            }

            for (float j = 0.0; j <= radius; j++) {
                for (float i = -radius; i <= 0.0; i++) {
                    vec3 c = texture2D(tDiffuse, vUv + vec2(i, j) / 512.0).rgb;
                    m[2] += c;
                    s[2] += c * c;
                }
            }

            for (float j = 0.0; j <= radius; j++) {
                for (float i = 0.0; i <= radius; i++) {
                    vec3 c = texture2D(tDiffuse, vUv + vec2(i, j) / 512.0).rgb;
                    m[3] += c;
                    s[3] += c * c;
                }
            }

            float minSigma2 = 1e+2;
            vec3 finalColor = vec3(0.0);

            for (int k = 0; k < 4; k++) {
                m[k] /= n;
                s[k] = abs(s[k] / n - m[k] * m[k]);

                float sigma2 = s[k].r + s[k].g + s[k].b;

                if (sigma2 < minSigma2) {
                    minSigma2 = sigma2;
                    finalColor = m[k];
                }
            }

            // Correction gamma + boost
            finalColor = pow(finalColor, vec3(0.85));
            finalColor *= 2.0;

            gl_FragColor = vec4(finalColor, 1.0);

        }
    `
};
